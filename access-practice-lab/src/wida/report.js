// WIDA Practice Tests report: practice proficiency levels by domain, composites (published ACCESS weights),
// the route each routed domain took, a by-standard tally, a full item review, and Speaking/Writing rating
// against sample answers. Plus the printable Writing booklet for grades 1–3.
import { BASE, html, icon, raw } from "../util.js";
import * as audioStore from "../audio-store.js";
import { takesFor } from "../recorder.js";
import { KEY_USE_LABELS, analyzeWriting, keyUseBreakdown, levelBreakdown, nextPracticeMoves } from "./analysis.js";
import {
  DOMAINS,
  composites,
  isCorrect,
  levelName,
  levelsFor,
  routeForRecord,
  speakingTasks,
  standardBreakdown,
  tierFor,
  writingTasks,
} from "./engine.js";
import { growthSummary, loadHistory } from "./history.js";
import { ensureCode, loadRecord, saveRecord } from "./store.js";
import { summaryFor } from "./summary.js";

const keptUrls = [];

const NAMES = {
  listening: ["Listening", "Comprensión auditiva"],
  reading: ["Reading", "Lectura"],
  speaking: ["Speaking", "Expresión oral"],
  writing: ["Writing", "Escritura"],
};
const STD = {
  SIL: ["Social and Instructional Language", "Lenguaje social y de instrucción"],
  LoLA: ["Language for Language Arts", "Lenguaje de artes del lenguaje"],
  LoMa: ["Language for Mathematics", "Lenguaje de matemáticas"],
  LoSc: ["Language for Science", "Lenguaje de ciencias"],
  LoSS: ["Language for Social Studies", "Lenguaje de estudios sociales"],
};
const COMP = {
  oral: ["Oral Language", "Lenguaje oral"],
  literacy: ["Literacy", "Lectoescritura"],
  comprehension: ["Comprehension", "Comprensión"],
  overall: ["Overall", "General"],
};
const tierName = (t) => (t === "BC" ? "B/C" : t === "preA" ? "Pre-A" : "A");

function levelBadge(I, n) {
  if (n == null) return html`<span class="wr-level is-none">${I.T("Not yet", "Todavía no")}</span>`;
  const [en, es] = levelName(n);
  return html`<span class="wr-level l-${Math.floor(n)}"
    ><strong>${n.toFixed(1)}</strong><span>${I.T(en, es)}</span></span
  >`;
}

function routedReview(I, form, rec, domain) {
  const answers = rec.domains?.[domain]?.answers || {};
  const route = routeForRecord(form, domain, rec);
  if (!Object.keys(answers).length) return "";
  return html`<details class="wr-review">
    <summary>
      ${I.T(`${NAMES[domain][0]}: review every question`, `${NAMES[domain][1]}: revisa cada pregunta`)}
    </summary>
    <p class="wr-route">
      ${I.T("Route taken:", "Ruta:")}
      ${route.folders.map((f) => html`<span class="wr-route-step is-${f.level}">${f.level === "entry" ? "E" : f.level}</span>`)}${route.stopped ? html` <em>${I.T("(stopped early, as ACCESS does)", "(terminó antes, como en ACCESS)")}</em>` : ""}
    </p>
    ${route.folders.map(
      (f) =>
        html`<section class="wr-folder">
          <h4>
            ${f.theme}
            <small
              >${f.standard} ·
              ${f.level === "entry" ? I.T("entry", "inicio") : `${I.T("folder", "carpeta")} ${f.level}`}</small
            >
          </h4>
          <ol>
            ${f.items.map((it) => {
              const a = answers[it.id];
              if (a == null) return "";
              const right = isCorrect(it, a);
              const pick = it.options.find((o) => o.id === a);
              const key = it.options.find((o) => o.id === it.answer);
              return html`<li class="${right ? "is-right" : "is-wrong"}">
                <p><strong>${it.stem}</strong> <small>PL ${it.targetLevel}</small></p>
                <p>
                  ${right ? icon("check") : icon("x")} ${I.T("Your answer:", "Tu respuesta:")}
                  ${pick?.text || "—"}${right ? "" : html` · ${I.T("Correct:", "Correcta:")} ${key?.text}`}
                </p>
                <p class="wr-why">${it.rationale}</p>
              </li>`;
            })}
          </ol>
        </section>`,
    )}
  </details>`;
}

function rateRow(I, domain, id, levels, current, teacher = null) {
  return html`<fieldset class="wr-rate">
    <legend>
      ${I.T("Which sample is most like this answer?", "¿Qué ejemplo se parece más a esta respuesta?")}
    </legend>
    ${levels.map((l) => html`<label><input type="radio" name="rate-${id}" value="${l}" data-wr-rate="${domain}" data-task="${id}" ${raw(String(current) === String(l) ? "checked" : "")} /> ${I.T(`Level ${l}`, `Nivel ${l}`)}</label>`)}
  </fieldset>
  ${current != null ? html`<p class="wr-rated-by">${I.T("Rated by: You", "Calificado por: Ti")}</p>` : ""}
  ${teacher != null ? html`<p class="wr-rated-by is-teacher">${I.T(`Rated by: Teacher · Level ${teacher}`, `Calificado por: Docente · Nivel ${teacher}`)}</p>` : ""}`;
}

function speakingReview(I, form, rec, cluster) {
  const d = rec.domains?.speaking;
  if (!d?.done && !Object.keys(d?.recorded || {}).length) return "";
  const list = speakingTasks(form, d.tier || "BC");
  return html`<section class="wr-block">
    <h3>${I.T("Speaking: listen and rate", "Expresión oral: escucha y califica")}</h3>
    <p class="wr-note">
      ${I.T("Play each recording (recordings stay only in this browser tab), compare it with the samples, and choose the closest level. A teacher can change any rating.", "Escucha cada grabación (solo quedan en esta pestaña), compárala con los ejemplos y elige el nivel más cercano. Un docente puede cambiar cualquier calificación.")}
    </p>
    ${list.map(({ folder, task }) => {
      const key = `wida:${cluster}:${task.id}`;
      const take = takesFor(key).at(-1);
      const ex = Object.entries(task.exemplars || {});
      return html`<article class="wr-task" data-wr-speak-task="${task.id}">
        <h4>${folder.theme} · PL ${task.targetLevel}</h4>
        <p><strong>${task.prompt}</strong></p>
        <div class="wr-audio-slot" data-wr-audio-slot="${task.id}">
          ${
            take
              ? html`<audio controls src="${take.url}"></audio>
                  <div class="wr-audio-actions">
                    ${audioStore.available() ? html`<button type="button" class="btn btn-small" data-wr-keep="${task.id}">${I.T("Keep on this device for teacher", "Guardar en este dispositivo para el docente")}</button>` : ""}
                    <a class="btn btn-small btn-ghost" href="${take.url}" download="wida-speaking-${task.id}.${take.extension || "webm"}">${I.T("Download clip", "Descargar audio")}</a>
                  </div>`
              : html`<p class="wr-note">${I.T("No recording in this tab. Rate from memory or ask your teacher.", "No hay grabación en esta pestaña. Califica de memoria o pregunta a tu docente.")}</p>`
          }
        </div>
        <ul class="wr-look">
          ${task.lookFor.map((x) => html`<li>${x}</li>`)}
        </ul>
        <dl class="wr-samples">
          ${ex.map(
            ([lv, text]) =>
              html`<dt>${I.T(`Level ${lv}`, `Nivel ${lv}`)}</dt>
                <dd>${text}</dd>`,
          )}
        </dl>
        ${rateRow(
          I,
          "speaking",
          task.id,
          ex.map(([lv]) => lv),
          d.ratings?.[task.id],
          d.teacherRatings?.[task.id],
        )}
      </article>`;
    })}
  </section>`;
}

function writingReview(I, form, rec) {
  const d = rec.domains?.writing;
  if (!d?.done && !Object.keys(d?.responses || {}).length) return "";
  return html`<section class="wr-block">
    <h3>${I.T("Writing: compare and rate", "Escritura: compara y califica")}</h3>
    ${writingTasks(form, d.tier || "BC").map((t) => {
      const ex = Object.entries(t.anchors || {});
      const resp = d.responses?.[t.id] || "";
      const xray = resp ? analyzeWriting(resp, t) : null;
      return html`<article class="wr-task">
        <h4>${t.title}</h4>
        <p><strong>${t.prompt}</strong></p>
        <div class="wr-response">
          ${resp ? raw(resp) : html`<em>${form.writingMode === "paper" ? I.T("Written in the paper booklet.", "Escrita en el cuadernillo.") : I.T("No response.", "Sin respuesta.")}</em>`}
        </div>
        ${
          xray && xray.words > 0
            ? html`<div class="wr-xray">
                <div class="wr-xray-chips">
                  <span>${I.T(`${xray.words} words`, `${xray.words} palabras`)}</span>
                  <span>${I.T(`${xray.sentences} sentences`, `${xray.sentences} oraciones`)}</span>
                  ${xray.wordBankTotal ? html`<span>${I.T(`Word bank: ${xray.wordBankUsed.length}/${xray.wordBankTotal}`, `Banco de palabras: ${xray.wordBankUsed.length}/${xray.wordBankTotal}`)}</span>` : ""}
                  <span>${I.T(`Connectors: ${xray.connectorsUsed.length}`, `Conectores: ${xray.connectorsUsed.length}`)}</span>
                  ${xray.numbersCited.length ? html`<span>${I.T(`Data cited: ${xray.numbersCited.length}`, `Datos citados: ${xray.numbersCited.length}`)}</span>` : ""}
                  ${xray.suggestedLevel != null ? html`<strong class="wr-xray-suggest">${I.T(`Closest sample: Level ${xray.suggestedLevel}`, `Ejemplo más cercano: Nivel ${xray.suggestedLevel}`)}</strong>` : ""}
                </div>
                ${
                  xray.tips.length
                    ? html`<ul class="wr-xray-tips">
                        ${xray.tips.map(([en, es]) => html`<li>${I.T(en, es)}</li>`)}
                      </ul>`
                    : ""
                }
              </div>`
            : ""
        }
        <ul class="wr-look">
          ${t.checklist.map((x) => html`<li>${x}</li>`)}
        </ul>
        <dl class="wr-samples">
          ${ex.map(
            ([lv, text]) =>
              html`<dt>${I.T(`Level ${lv}`, `Nivel ${lv}`)}</dt>
                <dd>${text}</dd>`,
          )}
        </dl>
        ${rateRow(
          I,
          "writing",
          t.id,
          ex.map(([lv]) => lv),
          d.ratings?.[t.id],
          d.teacherRatings?.[t.id],
        )}
      </article>`;
    })}
  </section>`;
}

export function reportHTML(I, form, cluster) {
  const rec = loadRecord(cluster);
  const code = ensureCode(rec);
  const levels = levelsFor(form, rec);
  const comps = composites(levels);
  const rows = standardBreakdown(form, rec);
  const keyUses = keyUseBreakdown(form, rec);
  const byLevel = levelBreakdown(form, rec);
  const moves = nextPracticeMoves(form, rec, cluster, BASE);
  const hist = loadHistory(cluster);
  const growth = growthSummary(hist, levels);
  const tier = tierFor(levels, rec.tierOverride);
  return html`<article class="wr-page">
    <header class="wr-head">
      <p class="eyebrow">${form.title}</p>
      <h1 tabindex="-1">${I.T("My practice report", "Mi informe de práctica")}</h1>
      <p class="lead">
        ${I.T("Practice levels on the ACCESS 1.0–6.0 scale, estimated from this practice form. ACCESS itself also reports scale scores; a practice form can only estimate the level, so treat these as a guide, not a score.", "Niveles de práctica en la escala de ACCESS de 1.0 a 6.0, estimados con esta prueba de práctica. ACCESS también da puntajes de escala; una prueba de práctica solo puede estimar el nivel, así que úsalos como guía, no como puntaje.")}
      </p>
      <p class="wr-code">
        ${I.T("Practice code:", "Código de práctica:")} <strong>${code}</strong>
        <span class="wr-code-note">${I.T("Your teacher can use this code with your summary. It has no name.", "Tu docente puede usar este código con tu resumen. No tiene nombre.")}</span>
      </p>
      <div class="row-actions">
        <button type="button" class="btn" data-wr-print>
          ${icon("print")} ${I.T("Print", "Imprimir")}
        </button>
        <button type="button" class="btn" data-wr-export>
          ${icon("download")} ${I.T("Export practice summary (.json)", "Exportar resumen de práctica (.json)")}
        </button>
        <a class="btn" href="${BASE}/wida-tests?cluster=${cluster}"
          >${I.T("Test menu", "Menú de pruebas")}</a
        >
      </div>
    </header>
    <section class="wr-block wr-export" aria-labelledby="wrExportTitle">
      <h2 id="wrExportTitle">${I.T("Share with your teacher", "Comparte con tu docente")}</h2>
      <p class="wr-note">
        ${I.T("The summary file has this practice code, your practice levels, your answers by skill and your writing. It has no name and no audio. It stays on this device until you send it.", "El archivo de resumen tiene este código de práctica, tus niveles de práctica, tus respuestas por destreza y tu escritura. No tiene nombre ni audio. Se queda en este dispositivo hasta que lo envíes.")}
      </p>
    </section>
    <section class="wr-grid" aria-label="${I.S("Levels by domain", "Niveles por destreza")}">
      ${DOMAINS.map(
        (d) =>
          html`<div class="wr-card is-${d}">
            <h2>${I.T(...NAMES[d])}</h2>
            ${levelBadge(I, levels[d])}
            ${(d === "speaking" || d === "writing") && rec.domains?.[d]?.tier ? html`<small>${I.T(`Tier ${tierName(rec.domains[d].tier)}`, `Nivel ${tierName(rec.domains[d].tier)}`)}</small>` : ""}
          </div>`,
      )}
    </section>
    ${
      Object.keys(comps).length
        ? html`<section
              class="wr-grid is-comp"
              aria-label="${I.S("Composite levels", "Niveles compuestos")}"
            >
              ${Object.entries(comps).map(
                ([k, v]) =>
                  html`<div class="wr-card">
                    <h2>${I.T(...COMP[k])}</h2>
                    ${levelBadge(I, v)}
                  </div>`,
              )}
            </section>
            <p class="wr-note">
              ${I.T("Composites use the ACCESS weights: Oral = 50% Listening + 50% Speaking; Literacy = 50% Reading + 50% Writing; Comprehension = 30% Listening + 70% Reading; Overall = 15% Listening + 15% Speaking + 35% Reading + 35% Writing.", "Los compuestos usan los pesos de ACCESS: Oral = 50 % auditiva + 50 % oral; Lectoescritura = 50 % lectura + 50 % escritura; Comprensión = 30 % auditiva + 70 % lectura; General = 15 % auditiva + 15 % oral + 35 % lectura + 35 % escritura.")}
            </p>`
        : ""
    }
    <p class="wr-note">
      ${I.T(`Speaking and Writing tier from Listening and Reading: ${tierName(tier)}.`, `Nivel de Expresión oral y Escritura según Comprensión auditiva y Lectura: ${tierName(tier)}.`)}
    </p>
    ${
      growth.count > 1 && Object.keys(growth.deltas).length
        ? html`<section class="wr-block wr-growth">
            <h3>${I.T(`Progress across ${growth.count} attempts`, `Progreso en ${growth.count} intentos`)}</h3>
            <div class="wr-growth-chips">
              ${Object.entries(growth.deltas).map(([k, delta]) => {
                const label = k === "overall" ? COMP.overall : NAMES[k] || [k, k];
                const sign = delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1);
                return html`<span class="wr-delta ${delta > 0 ? "is-up" : delta < 0 ? "is-down" : ""}">${I.T(...label)}: <strong>${sign}</strong></span>`;
              })}
            </div>
          </section>`
        : ""
    }
    ${
      moves.length
        ? html`<section class="wr-block wr-moves">
            <h3>${I.T("Your next practice moves", "Tus próximos pasos de práctica")}</h3>
            <ul class="wr-moves-grid" role="list">
              ${moves.map(
                (m) => html`<li>
                  <div>
                    <strong>${I.T(m.titleEn, m.titleEs)}</strong>
                    <p>${I.T(m.reasonEn, m.reasonEs)}</p>
                  </div>
                  <a class="btn btn-small btn-primary" href="${m.href}">${I.T("Practice", "Practicar")} ${icon("arrow-right")}</a>
                </li>`,
              )}
            </ul>
          </section>`
        : ""
    }
    ${
      byLevel.length
        ? html`<section class="wr-block">
            <h3>${I.T("By question level", "Por nivel de pregunta")}</h3>
            <p class="wr-note">
              ${I.T("Each question has a level. This shows how you did as the questions got harder.", "Cada pregunta tiene un nivel. Esto muestra cómo te fue cuando las preguntas se hicieron más difíciles.")}
            </p>
            <ul class="wr-klu-list" role="list">
              ${byLevel.map(
                (k) => html`<li>
                  <span class="wr-klu-name">${I.T(`Level ${k.level}`, `Nivel ${k.level}`)}</span>
                  <span class="wr-klu-bar" aria-hidden="true"><span style="width:${k.pct}%"></span></span>
                  <span class="wr-klu-num">${k.right} / ${k.total}</span>
                </li>`,
              )}
            </ul>
          </section>`
        : ""
    }
    ${
      keyUses.length
        ? html`<section class="wr-block">
            <h3>${I.T("By Key Language Use", "Por uso clave del lenguaje")}</h3>
            <ul class="wr-klu-list" role="list">
              ${keyUses.map(
                (k) => html`<li>
                  <span class="wr-klu-name">${I.T(...KEY_USE_LABELS[k.keyUse])}</span>
                  <span class="wr-klu-bar" aria-hidden="true"><span style="width:${k.pct}%"></span></span>
                  <span class="wr-klu-num">${k.right} / ${k.total}</span>
                </li>`,
              )}
            </ul>
          </section>`
        : ""
    }
    ${
      rows.length
        ? html`<section class="wr-block">
            <h3>${I.T("By standard", "Por estándar")}</h3>
            <table class="wr-table">
              <thead>
                <tr>
                  <th>${I.T("Domain", "Destreza")}</th>
                  <th>${I.T("Standard", "Estándar")}</th>
                  <th>${I.T("Correct", "Correctas")}</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map(
                  (r) =>
                    html`<tr>
                      <td>${I.T(...NAMES[r.domain])}</td>
                      <td>${I.T(...STD[r.standard])}</td>
                      <td>${r.right} / ${r.total}</td>
                    </tr>`,
                )}
              </tbody>
            </table>
          </section>`
        : ""
    }
    ${routedReview(I, form, rec, "listening")} ${routedReview(I, form, rec, "reading")}
    ${speakingReview(I, form, rec, cluster)} ${writingReview(I, form, rec)}
  </article>`;
}

export function onReportChange(e, cluster) {
  const el = e.target.closest("[data-wr-rate]");
  if (!el) return false;
  const rec = loadRecord(cluster);
  const d = (rec.domains[el.dataset.wrRate] ||= {});
  d.ratings ||= {};
  d.ratings[el.dataset.task] = Number(el.value);
  saveRecord(rec);
  return true;
}

export async function mountReport(root, I, cluster) {
  unmountReport();
  if (!audioStore.available()) return;
  const kept = await audioStore.list();
  const byTask = new Map(kept.map((m) => [m.task, m]));
  for (const slot of root.querySelectorAll("[data-wr-audio-slot]")) {
    const taskId = slot.dataset.wrAudioSlot;
    const key = `wida:${cluster}:${taskId}`;
    const meta = byTask.get(key);
    if (!meta) continue;
    const url = await audioStore.urlFor(meta.id);
    if (!url) continue;
    keptUrls.push(url);
    slot.innerHTML = `<audio controls src="${url}"></audio><div class="wr-audio-actions"><span class="wr-kept-tag">${I.S("Kept on this device", "Guardado en este dispositivo")}</span><button type="button" class="btn btn-small btn-ghost" data-wr-unkeep="${meta.id}" data-wr-task="${taskId}">${I.S("Delete", "Borrar")}</button></div>`;
  }
}

export function unmountReport() {
  for (const u of keptUrls.splice(0)) URL.revokeObjectURL(u);
}

export async function onReportClick(e, I, cluster) {
  const exportBtn = e.target.closest("[data-wr-export]");
  if (exportBtn) {
    const { loadWidaForm } = await import("../content.js");
    const form = await loadWidaForm(cluster);
    const rec = loadRecord(cluster);
    const summary = summaryFor(form, rec, cluster);
    const blob = new Blob([JSON.stringify(summary, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wida-practice-${cluster}-${summary.code || "summary"}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    exportBtn.textContent = I.S("Summary saved", "Resumen guardado");
    return true;
  }
  const keepBtn = e.target.closest("[data-wr-keep]");
  if (keepBtn) {
    const taskId = keepBtn.dataset.wrKeep;
    const key = `wida:${cluster}:${taskId}`;
    const take = takesFor(key).at(-1);
    if (!take) return true;
    const saved = await audioStore.keep(take, key);
    if (saved) {
      keepBtn.disabled = true;
      keepBtn.textContent = I.S("Kept on this device", "Guardado en este dispositivo");
    }
    return true;
  }
  const delBtn = e.target.closest("[data-wr-unkeep]");
  if (delBtn) {
    await audioStore.remove(delBtn.dataset.wrUnkeep);
    const slot = delBtn.closest("[data-wr-audio-slot]");
    if (slot) slot.innerHTML = `<p class="wr-note">${I.S("Recording deleted from this device.", "Grabación borrada de este dispositivo.")}</p>`;
    return true;
  }
  return false;
}

/** Printable Writing booklet (grades 1–3 handwrite on ACCESS). */
export function bookletHTML(I, form, cluster) {
  const rec = loadRecord(cluster);
  const levels = levelsFor(form, rec);
  const tier = rec.domains?.writing?.tier || tierFor(levels, rec.tierOverride);
  const lines = (n) =>
    html`<div class="wb-lines">${Array.from({ length: n }, () => html`<span></span>`)}</div>`;
  return html`<article class="wb-page">
    <header class="wb-head no-print-hide">
      <h1 tabindex="-1">${I.T("Writing Booklet", "Cuadernillo de escritura")} · ${form.title}</h1>
      <p>
        ${I.T(`Tier ${tierName(tier)}. Print, then write your answers on the lines.`, `Nivel ${tierName(tier)}. Imprime y escribe tus respuestas en las líneas.`)}
      </p>
      <button type="button" class="btn btn-primary" data-wr-print>
        ${icon("print")} ${I.T("Print", "Imprimir")}
      </button>
    </header>
    <p class="wb-name">Name: ______________________________</p>
    ${writingTasks(form, tier).map(
      (t, i) =>
        html`<section class="wb-task">
          <h2>Task ${i + 1}: ${t.title}</h2>
          <p>${t.directions}</p>
          ${t.picture?.svg ? html`<img src="${BASE}/${t.picture.svg}" alt="${t.picture.alt}" width="420" height="262" />` : ""}
          ${t.stimulus.map((p) => html`<p>${p}</p>`)}
          ${t.model ? html`<p class="wb-model"><strong>Model:</strong> ${t.model}</p>` : ""}
          <p><strong>${t.prompt}</strong></p>
          ${lines(cluster === "1" ? 6 : 10)}
        </section>`,
    )}
  </article>`;
}
