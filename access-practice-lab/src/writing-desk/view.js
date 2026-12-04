import { BASE, html, toHtml, storage, ensureStylesheet } from "../util.js";
import { TOPICS, MOVES, selection, initialPlan, planText, revisionNotes } from "./model.js";

import { getLessonSource, lessonConnectionsHTML } from "./lesson-links.js";

let active = null;
const deskURL = (ctx, origin, topic, move) => {
  const q = new URLSearchParams({ grades: ctx.band });
  q.set(origin === "twr" ? "desk" : "tab", origin === "twr" ? "1" : "desk");
  if (topic) q.set("topic", topic);
  if (move) q.set("move", move);
  return `${BASE}/${origin === "twr" ? "twr" : "write"}?${q}`;
};
export function deskInviteHTML(I, ctx, origin) {
  return html`<section class="panel" aria-labelledby="writingDeskInvite"><h2 id="writingDeskInvite">${I.T("From a sentence to a paragraph", "De una oración a un párrafo")}</h2><p>${I.T("Read a short source. Try because, but, so; expand or combine sentences; then plan a paragraph of your own. Keep drafts and compare your revisions.", "Lee una fuente breve. Practica because, but, so; amplía o combina oraciones; luego planea tu propio párrafo. Guarda borradores y compara tus revisiones.")}</p><a class="btn btn-primary" href="${deskURL(ctx, origin)}">${I.T("Open my writing desk", "Abrir mi mesa de escritura")}</a></section>`;
}
function load(key, topic) {
  try {
    const v = JSON.parse(storage.get(key) || "null");
    if (v && typeof v.draft === "string" && v.fields && typeof v.fields === "object") {
      return {
        fields: Object.fromEntries(
          Object.entries(v.fields).filter(([, x]) => typeof x === "string"),
        ),
        draft: v.draft,
        versions: Array.isArray(v.versions)
          ? v.versions.filter((x) => typeof x?.text === "string").slice(-8)
          : [],
      };
    }
  } catch {}
  return initialPlan(topic);
}
function persist() {
  const ok = storage.set(active.key, JSON.stringify(active.state));
  const el = document.querySelector("[data-desk-save]");
  if (el)
    el.textContent = active.I.S(
      ok ? "Saved on this device." : "Kept for this session. Download a copy before closing.",
      ok
        ? "Guardado en este dispositivo."
        : "Guardado para esta sesión. Descarga una copia antes de cerrar.",
    );
}
function fieldsHTML(I, move, state) {
  return html`<div class="wd-fields">${move.fields.map(([key, en, es]) => html`<label class="wd-field" for="wd-${key}"><span>${I.T(en, es)}</span><textarea id="wd-${key}" data-desk-field="${key}" rows="${key === "stem" || key === "kernel" ? "2" : "3"}" maxlength="6000">${state.fields[key] || ""}</textarea></label>`)}</div>`;
}
function notesHTML(I, draft) {
  const notes = revisionNotes(draft);
  return html`${notes.length ? html`<ul class="wd-notes">${notes.map((n) => html`<li>${n.met === true ? I.T("Found:", "Encontrado:") : n.met === false ? I.T("Take a look:", "Revisa:") : I.T("Your check:", "Tu revisión:")} ${I.T(...n.label)}</li>`)}</ul><p>${I.T("These are editing reminders. They do not check whether your ideas or evidence are correct.", "Estos son recordatorios de edición. No comprueban si tus ideas o tu evidencia son correctas.")}</p>` : html`<p>${I.T("Write a draft, then check one thing at a time.", "Escribe un borrador y luego revisa una cosa a la vez.")}</p>`}`;
}
function historyHTML(I, state) {
  return html`${state.versions.length ? html`<div class="wd-compare"><section><h3>${I.T("Earlier saved draft", "Borrador anterior guardado")}</h3><p class="wd-preserve">${state.versions[0].text}</p></section><section><h3>${I.T("Current draft", "Borrador actual")}</h3><p class="wd-preserve" data-desk-current>${state.draft}</p></section></div>` : ""}${state.versions.length ? html`<ol class="wd-history">${state.versions.map((v, i) => html`<li><details><summary>${I.T(`Saved draft ${i + 1}`, `Borrador guardado ${i + 1}`)}</summary><p class="wd-preserve">${v.text}</p><button type="button" class="btn" data-desk-restore="${i}">${I.T("Use this version", "Usar esta versión")}</button></details></li>`)}</ol>` : html`<p>${I.T("Save a draft before revising. Your last eight saved versions stay here.", "Guarda un borrador antes de revisarlo. Tus últimas ocho versiones guardadas quedan aquí.")}</p>`}`;
}
export async function renderDesk(ctx, I, origin) {
  await ensureStylesheet("writing-desk.css");
  const selected = selection(location.search);
  const topic = (await getLessonSource(location.search, ctx.band)) || selected.topic;
  const move = selected.move;
  const connections = await lessonConnectionsHTML(I, ctx, topic);
  const key = `accessPracticeLab:v1:writing-desk:${ctx.band}:${topic.id}:${move.id}`;
  const state = load(key, topic);
  active = { key, state, I, origin, topic, move, ctx };
  return {
    title: I.S("My writing desk", "Mi mesa de escritura"),
    html: html`<article class="writing-desk" data-writing-desk data-no-studio-video>
    <header class="wd-header"><nav aria-label="${I.S("Writing navigation", "Navegación de escritura")}"><a href="${BASE}/write?grades=${ctx.band}">${I.T("Writing Studio", "Estudio de escritura")}</a><a href="${BASE}/twr?grades=${ctx.band}">${I.T("TWR practice", "Práctica de TWR")}</a></nav><p class="wd-kicker">${I.T("Read. Rehearse. Write. Revise.", "Lee. Ensaya. Escribe. Revisa.")}</p><h1 tabindex="-1">${I.T("My writing desk", "Mi mesa de escritura")}</h1><p>${I.T("Make a sentence work, then give your idea room to grow.", "Haz que una oración funcione y luego desarrolla tu idea.")}</p><p class="wd-privacy">${I.T("Your writing stays on this device. Each topic and strategy has its own notebook.", "Tu escritura queda en este dispositivo. Cada tema y estrategia tiene su propio cuaderno.")}</p></header>
    <div class="wd-controls"><label for="wd-source-choice">${I.T("Choose a source", "Elige una fuente")}<select id="wd-source-choice" data-desk-select="topic">${topic.origin ? html`<option value="${topic.id}" selected>${I.S(...topic.title)}</option>` : ""}${TOPICS.map((t) => html`<option value="${t.id}" ${t.id === topic.id ? html`selected` : ""}>${I.S(...t.title)}</option>`)}</select></label><label for="wd-move-choice">${I.T("Choose a writing move", "Elige una estrategia")}<select id="wd-move-choice" data-desk-select="move">${MOVES.map((m) => html`<option value="${m.id}" ${m.id === move.id ? html`selected` : ""}>${I.S(...m.title)}</option>`)}</select></label></div>
    <div class="wd-layout"><aside class="wd-source" aria-labelledby="wd-source-h"><p class="wd-step">${I.T("Read and think", "Lee y piensa")}</p><h2 id="wd-source-h">${I.T(...topic.title)}</h2>${topic.source ? html`<p class="wd-caption">${topic.origin ? html`${I.T("Source from your lesson:", "Fuente de tu lección:")} <a href="${topic.origin.href}">${I.T(...topic.origin.title)}</a>` : I.T("An original classroom scenario. Use only the facts provided when you cite this source.", "Una situación original de aula. Usa solo los datos proporcionados al citar esta fuente.")}</p><blockquote lang="en">${topic.source}</blockquote><details open><summary>${I.T("Facts to return to", "Datos para consultar")}</summary><ul lang="en">${topic.facts.map((f) => html`<li><span>${f}</span> <button class="btn" type="button" data-desk-fact="${f}" aria-label="${I.S(`Collect fact: ${f}`, `Guardar dato: ${f}`)}">${I.T("Collect fact", "Guardar dato")}</button></li>`)}</ul></details><p><strong>${I.T("Useful words", "Palabras útiles")}</strong></p><p class="wd-wordbank" lang="en">${topic.words.map((w) => html`<span>${w}</span>`)}</p>` : html`<label class="wd-field" for="wd-source"><span>${I.T("My source title and notes", "Título de mi fuente y notas")}</span><textarea id="wd-source" data-desk-field="source" rows="8" maxlength="12000">${state.fields.source || ""}</textarea></label>`}<label class="wd-field" for="wd-evidence"><span>${I.T("My evidence notes", "Mis notas de evidencia")}</span><textarea id="wd-evidence" data-desk-field="evidence" rows="4" maxlength="12000">${state.fields.evidence || ""}</textarea></label><h3>${I.T("Think about it", "Piénsalo")}</h3><p>${I.T(...topic.prompt)}</p><p class="wd-talk">${I.T("Say your idea to yourself or a partner before writing. You can rehearse in any language.", "Di tu idea para ti o a un compañero antes de escribir. Puedes ensayar en cualquier idioma.")}</p></aside>
    <section class="wd-plan" aria-labelledby="wd-plan-h"><p class="wd-step">${I.T("Make a plan", "Haz un plan")}</p><h2 id="wd-plan-h">${I.T(...move.title)}</h2><p>${I.T(...move.purpose)}</p><details class="wd-support"><summary>${I.T("Show guidance and a different example", "Ver orientación y un ejemplo diferente")}</summary><p>${I.T(...move.hints)}</p><blockquote lang="en">${move.example}</blockquote><p>${I.T("The example uses a different topic. Build your own response from your source.", "El ejemplo usa un tema diferente. Crea tu respuesta con tu fuente.")}</p></details>${fieldsHTML(I, move, state)}<button class="btn" type="button" data-desk-action="plan">${I.T("Add my plan to the draft", "Añadir mi plan al borrador")}</button><p class="wd-caption">${I.T("Adds your notes below any writing already in the draft. Turn notes into sentences before finishing.", "Añade tus notas debajo de lo que ya escribiste. Convierte las notas en oraciones antes de terminar.")}</p></section></div>
    <section class="wd-draft" aria-labelledby="wd-draft-h"><div><p class="wd-step">${I.T("Write and revise", "Escribe y revisa")}</p><h2 id="wd-draft-h">${I.T("My draft", "Mi borrador")}</h2></div><label class="wd-field" for="wd-draft"><span>${I.T("Write for someone who has not read your source.", "Escribe para alguien que no ha leído tu fuente.")}</span><textarea id="wd-draft" data-desk-draft rows="10" maxlength="30000">${state.draft}</textarea></label><p class="wd-save" data-desk-save>${I.T(storage.isVolatile ? "Kept for this session. Download a copy before closing." : "Changes save on this device as you write.", storage.isVolatile ? "Guardado para esta sesión. Descarga una copia antes de cerrar." : "Los cambios se guardan en este dispositivo mientras escribes.")}</p><div class="wd-actions"><button class="btn btn-primary" type="button" data-desk-action="snapshot">${I.T("Save a draft to compare", "Guardar un borrador para comparar")}</button><button class="btn" type="button" data-desk-action="review">${I.T("Check my revision", "Revisar mi edición")}</button><button class="btn" type="button" data-desk-action="download">${I.T("Download my notebook", "Descargar mi cuaderno")}</button><button class="btn" type="button" data-desk-action="print">${I.T("Print my notebook", "Imprimir mi cuaderno")}</button></div><p data-desk-status role="status"></p><div class="wd-review" data-desk-review hidden></div><details class="wd-versions"><summary>${I.T("Compare saved drafts", "Comparar borradores guardados")}</summary><div data-desk-history>${historyHTML(I, state)}</div></details></section>
    ${connections}
    <footer class="wd-footer">${topic.origin ? html`<p><a class="btn btn-primary" href="${topic.origin.href}">${I.T("Return to my lesson", "Volver a mi lección")}: ${I.T(...topic.origin.title)}</a></p>` : ""}<h2>${I.T("Carry this move into your next piece", "Lleva esta estrategia a tu próximo texto")}</h2><p>${I.T("Choose a source-based Writing Studio task or practice the sentence skill in a TWR set. Your notebook will be here when you return on this device.", "Elige una tarea del Estudio de escritura basada en fuentes o practica la destreza en un conjunto de TWR. Tu cuaderno estará aquí al volver en este dispositivo.")}</p><a class="btn" href="${BASE}/${origin === "twr" ? "write" : "twr"}?grades=${ctx.band}">${origin === "twr" ? I.T("Choose a writing task", "Elegir una tarea de escritura") : I.T("Practice a TWR strategy", "Practicar una estrategia de TWR")}</a></footer>
    </article>`,
  };
}
const rootFor = (e) =>
  e.target instanceof Element ? e.target.closest("[data-writing-desk]") : null;
const status = (text) => {
  const el = document.querySelector("[data-desk-status]");
  if (el) el.textContent = text;
};
function saveVersion() {
  const { state } = active;
  if (!state.draft.trim() || state.versions.at(-1)?.text === state.draft) return false;
  state.versions.push({ text: state.draft, at: new Date().toISOString() });
  state.versions = state.versions.slice(-8);
  return true;
}
function refreshHistory() {
  document.querySelector("[data-desk-history]").innerHTML = toHtml(
    historyHTML(active.I, active.state),
  );
}
export function onDeskInput(e) {
  if (!active || !rootFor(e)) return false;
  const t = e.target;
  if (t.matches("[data-desk-field]")) active.state.fields[t.dataset.deskField] = t.value;
  else if (t.matches("[data-desk-draft]")) {
    active.state.draft = t.value;
    const comparison = document.querySelector("[data-desk-current]");
    if (comparison) comparison.textContent = t.value;
    document.querySelector("[data-desk-review]").hidden = true;
  } else return false;
  persist();
  return true;
}
export function onDeskChange(e, ctx) {
  if (!active || !rootFor(e) || !e.target.matches("[data-desk-select]")) return false;
  const t = e.target;
  const topic = t.dataset.deskSelect === "topic" ? t.value : active.topic.id;
  const move = t.dataset.deskSelect === "move" ? t.value : active.move.id;
  persist();
  // Use normal lab navigation so the router and history keep their existing contract.
  const a = document.createElement("a");
  const destination = new URL(deskURL(ctx, active.origin, topic, move), location.origin);
  if (t.dataset.deskSelect === "move" && active.topic.sourceQuery) {
    for (const [key, value] of Object.entries(active.topic.sourceQuery)) destination.searchParams.set(key, value);
  }
  a.href = destination.href;
  document.body.append(a);
  a.click();
  a.remove();
  return true;
}
export function onDeskClick(e, ctx) {
  if (!active || !rootFor(e)) return false;
  const b = e.target.closest("[data-desk-action], [data-desk-restore], [data-desk-fact]");
  if (!b) return false;
  const { I, state, move, topic } = active;
  const draft = document.querySelector("[data-desk-draft]");
  if (b.hasAttribute("data-desk-fact")) {
    const fact = b.dataset.deskFact;
    const lines = (state.fields.evidence || "").split("\n");
    if (!lines.includes(fact)) lines.push(fact);
    state.fields.evidence = lines.filter(Boolean).join("\n");
    document.querySelector("#wd-evidence").value = state.fields.evidence;
    status(
      I.S("Fact collected in your evidence notes.", "Dato guardado en tus notas de evidencia."),
    );
  } else if (b.hasAttribute("data-desk-restore")) {
    const saved = state.versions[Number(b.dataset.deskRestore)];
    if (!saved) return true;
    saveVersion();
    state.draft = saved.text;
    draft.value = state.draft;
    document.querySelector("[data-desk-review]").hidden = true;
    refreshHistory();
    status(
      I.S(
        "Version restored. Your previous draft was kept in saved drafts.",
        "Versión recuperada. Tu borrador anterior quedó guardado.",
      ),
    );
  } else if (b.dataset.deskAction === "plan") {
    const text = planText(move, state.fields);
    if (!text) {
      status(I.S("Write your idea in the plan first.", "Primero escribe tu idea en el plan."));
      return true;
    }
    saveVersion();
    state.draft = `${state.draft.trim() ? `${state.draft.trim()}\n\n` : ""}${text}`;
    draft.value = state.draft;
    refreshHistory();
    document.querySelector("[data-desk-review]").hidden = true;
    draft.focus();
    status(
      I.S(
        "Plan added. Read it and turn your notes into sentences.",
        "Plan añadido. Léelo y convierte tus notas en oraciones.",
      ),
    );
  } else if (b.dataset.deskAction === "snapshot") {
    const added = saveVersion();
    refreshHistory();
    status(
      I.S(
        added
          ? "Draft saved. Revise below, then open Compare saved drafts to see both versions."
          : "Write something new before saving another draft.",
        added
          ? "Borrador guardado. Revisa abajo y abre Comparar borradores guardados para ver ambas versiones."
          : "Escribe algo nuevo antes de guardar otro borrador.",
      ),
    );
  } else if (b.dataset.deskAction === "review") {
    const panel = document.querySelector("[data-desk-review]");
    panel.innerHTML = toHtml(notesHTML(I, state.draft));
    panel.hidden = false;
    status(
      I.S(
        "Revision reminders are below the buttons.",
        "Los recordatorios de revisión están debajo de los botones.",
      ),
    );
  } else if (b.dataset.deskAction === "download") {
    const notebook = [
      I.S("My writing notebook", "Mi cuaderno de escritura"),
      I.S(...topic.title),
      I.S(...move.title),
      topic.source || state.fields.source || "",
      I.S("My evidence notes", "Mis notas de evidencia"),
      state.fields.evidence || "",
      ...move.fields.map(([k, en, es]) => `${I.S(en, es)}\n${state.fields[k] || ""}`),
      I.S("My draft", "Mi borrador"),
      state.draft,
      ...state.versions.map(
        (v, i) => `${I.S("Saved draft", "Borrador guardado")} ${i + 1}\n${v.text}`,
      ),
    ].join("\n\n");
    const url = URL.createObjectURL(new Blob([notebook], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "my-writing-notebook.txt";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status(I.S("Notebook downloaded.", "Cuaderno descargado."));
  } else if (b.dataset.deskAction === "print") {
    // Textareas do not print long responses reliably. An inert text-only print copy keeps every line.
    const copy = document.createElement("section");
    copy.className = "wd-print-copy";
    const parts = [
      I.S("My writing notebook", "Mi cuaderno de escritura"),
      I.S(...topic.title),
      topic.source || state.fields.source || "",
      I.S("My evidence notes", "Mis notas de evidencia"),
      state.fields.evidence || "",
      I.S(...move.title),
      ...move.fields.map(([k, en, es]) => `${I.S(en, es)}\n${state.fields[k] || ""}`),
      I.S("My draft", "Mi borrador"),
      state.draft,
    ];
    for (const text of parts) {
      const p = document.createElement("p");
      p.textContent = text;
      copy.append(p);
    }
    document.querySelectorAll(".wd-print-copy").forEach((n) => n.remove());
    document.querySelector("[data-writing-desk]").append(copy);
    window.print();
  }
  persist();
  return true;
}
