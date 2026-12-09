// WIDA Practice Tests report: practice proficiency levels by domain, composites (published ACCESS weights),
// the route each routed domain took, a by-standard tally, a full item review, and Speaking/Writing rating
// against sample answers. Plus the printable Writing booklet for grades 1–3.
import { BASE, html, icon, raw } from "../util.js";
import { takesFor } from "../recorder.js";
import {
  DOMAINS,
  composites,
  isCorrect,
  levelName,
  levelsFor,
  routeFor,
  speakingTasks,
  standardBreakdown,
  tierFor,
  writingTasks,
} from "./engine.js";
import { loadRecord, saveRecord } from "./store.js";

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
  const route = routeFor(form, domain, answers);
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

function rateRow(I, domain, id, levels, current) {
  return html`<fieldset class="wr-rate">
    <legend>
      ${I.T("Which sample is most like this answer?", "¿Qué ejemplo se parece más a esta respuesta?")}
    </legend>
    ${levels.map((l) => html`<label><input type="radio" name="rate-${id}" value="${l}" data-wr-rate="${domain}" data-task="${id}" ${raw(String(current) === String(l) ? "checked" : "")} /> ${I.T(`Level ${l}`, `Nivel ${l}`)}</label>`)}
  </fieldset>`;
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
      const take = takesFor(`wida:${cluster}:${task.id}`).at(-1);
      const ex = Object.entries(task.exemplars || {});
      return html`<article class="wr-task">
        <h4>${folder.theme} · PL ${task.targetLevel}</h4>
        <p><strong>${task.prompt}</strong></p>
        ${take ? html`<audio controls src="${take.url}"></audio>` : html`<p class="wr-note">${I.T("No recording in this tab. Rate from memory or ask your teacher.", "No hay grabación en esta pestaña. Califica de memoria o pregunta a tu docente.")}</p>`}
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
      return html`<article class="wr-task">
        <h4>${t.title}</h4>
        <p><strong>${t.prompt}</strong></p>
        <div class="wr-response">
          ${d.responses?.[t.id] ? raw(d.responses[t.id]) : html`<em>${form.writingMode === "paper" ? I.T("Written in the paper booklet.", "Escrita en el cuadernillo.") : I.T("No response.", "Sin respuesta.")}</em>`}
        </div>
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
        )}
      </article>`;
    })}
  </section>`;
}

export function reportHTML(I, form, cluster) {
  const rec = loadRecord(cluster);
  const levels = levelsFor(form, rec);
  const comps = composites(levels);
  const rows = standardBreakdown(form, rec);
  const tier = tierFor(levels, rec.tierOverride);
  return html`<article class="wr-page">
    <header class="wr-head">
      <p class="eyebrow">${form.title}</p>
      <h1 tabindex="-1">${I.T("My practice report", "Mi informe de práctica")}</h1>
      <p class="lead">
        ${I.T("Practice levels on the ACCESS 1.0–6.0 scale, estimated from this practice form. ACCESS itself also reports scale scores; a practice form can only estimate the level, so treat these as a guide, not a score.", "Niveles de práctica en la escala de ACCESS de 1.0 a 6.0, estimados con esta prueba de práctica. ACCESS también da puntajes de escala; una prueba de práctica solo puede estimar el nivel, así que úsalos como guía, no como puntaje.")}
      </p>
      <div class="row-actions">
        <button type="button" class="btn" data-wr-print>
          ${icon("print")} ${I.T("Print", "Imprimir")}
        </button>
        <a class="btn" href="${BASE}/wida-tests?cluster=${cluster}"
          >${I.T("Test menu", "Menú de pruebas")}</a
        >
      </div>
    </header>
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
