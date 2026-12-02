// A shared practice set (/set and /set/done). A teacher shares a link to a short list of real lab activities. The student
// does them with no account, and at the end gets a short completion code to give the teacher. The code is a typo-checked
// receipt (shared/assign-receipt/code.js): it holds no name and no answers, and it is not tamper-proof. Nothing is sent
// anywhere. The only thing kept on the device is when the student started, so older practice on a shared device does
// not count toward the set.
import { findActivity, loadIndex } from "../content.js";
import { i18nFor } from "../i18n.js";
import { loadRecord, isActivityComplete } from "../store.js";
import { BASE, announce, copyText, html, storage } from "../util.js";
import { encodeReceipt, MAX_TAG, normalizeTag, RESULT_LABEL } from "../../../shared/assign-receipt/code.js";
import { resultsFromRecords } from "../../../shared/assign-receipt/results.js";
import { parseSetLink, registryFromIndex, setCodeOf, setQuery } from "../../../shared/assign-receipt/set.js";

const START_KEY = (setId) => `accessPracticeLab:setStart:${setCodeOf(setId)}`;
const startOf = (setId) => Number(storage.get(START_KEY(setId))) || 0;
let current = null;

function loadStyles() {
  if (document.getElementById("set-css")) return;
  const link = Object.assign(document.createElement("link"), { id: "set-css", rel: "stylesheet", href: `${BASE}/set.css?v=1` });
  document.head.append(link);
}

const playHref = (set, registry, index = 0) => {
  const first = registry.get(set.ids[0]);
  const q = new URLSearchParams({ ids: set.ids.join(","), i: String(index), grades: first?.band || "3-5", set: "1" });
  if (set.label) q.set("t", set.label);
  return `${BASE}/play?${q}`;
};

async function load(ctx) {
  const registry = registryFromIndex(await loadIndex());
  const set = parseSetLink(new URLSearchParams(location.search), registry);
  return { registry, set };
}

function problem(I, message) {
  return {
    title: I.S("Practice set", "Conjunto de práctica"),
    html: html`<section class="panel set-page" role="alert">
      <h1 tabindex="-1">${I.T("This link does not work", "Este enlace no funciona")}</h1>
      <p>${message}</p>
      <p>${I.T("Ask your teacher for the link again.", "Pida el enlace otra vez a su docente.")}</p>
    </section>`,
  };
}

export async function render(ctx) {
  loadStyles();
  const I = i18nFor(ctx);
  const { registry, set } = await load(ctx);
  if (!set.ok) {
    current = null;
    return problem(I, set.message);
  }
  const done = ctx.route.id === "done";
  const titleOf = (id) => registry.get(id)?.title || id;
  const heading = set.label || I.S("Practice set", "Conjunto de práctica");
  if (!done) {
    current = { set, registry, done: false };
    const started = startOf(set.setId) > 0;
    return {
      title: heading,
      html: html`<section class="panel set-page" aria-labelledby="set-h">
        <p class="eyebrow">${I.T("Shared practice set", "Conjunto de práctica compartido")}</p>
        <h1 id="set-h" tabindex="-1">${heading}</h1>
        <p class="lead">${I.T(`${set.ids.length} ${set.ids.length === 1 ? "activity" : "activities"}. No account and no name needed.`, `${set.ids.length} ${set.ids.length === 1 ? "actividad" : "actividades"}. No necesita cuenta ni nombre.`)}</p>
        <ol class="set-list">${set.ids.map((id) => html`<li>${titleOf(id)}</li>`)}</ol>
        <p class="set-note">${I.T("Your answers stay on this device. At the end you get a short code to give your teacher. The code has no name in it.", "Sus respuestas se quedan en este dispositivo. Al final recibe un código corto para dárselo a su docente. El código no tiene su nombre.")}</p>
        <div class="set-actions">
          <button type="button" class="btn btn-primary" data-set-start>${started ? I.T("Continue the set", "Continuar el conjunto") : I.T("Start the set", "Empezar el conjunto")}</button>
          ${started ? html`<button type="button" class="btn" data-set-restart>${I.T("Start over", "Empezar de nuevo")}</button>` : ""}
          <a class="btn" href="${BASE}/set/done?${setQuery(set)}">${I.T("Get my code", "Obtener mi código")}</a>
        </div>
      </section>`,
    };
  }
  const start = startOf(set.setId);
  const recs = new Map();
  for (const id of set.ids) {
    const found = await findActivity(id).catch(() => null);
    if (found) recs.set(id, loadRecord(found.band, found.domain, found.level));
  }
  const values = resultsFromRecords({
    ids: set.ids,
    start,
    resultOf: (id) => recs.get(id)?.results?.[id],
    isComplete: (id) => Boolean(recs.get(id)) && isActivityComplete(recs.get(id), id),
  });
  const finished = values.filter((v) => v > 0).length;
  current = { set, registry, done: true, values, tag: "" };
  const firstOpen = values.findIndex((v) => v === 0);
  const code = encodeReceipt({ setId: set.setId, results: values });
  return {
    title: I.S("Your code", "Su código"),
    html: html`<section class="panel set-page" aria-labelledby="set-h">
      <p class="eyebrow">${heading}</p>
      <h1 id="set-h" tabindex="-1">${I.T("Your code", "Su código")}</h1>
      <p class="lead">${I.T(`You finished ${finished} of ${set.ids.length} activities.`, `Terminó ${finished} de ${set.ids.length} actividades.`)}</p>
      <ol class="set-list">${set.ids.map((id, i) => html`<li>${titleOf(id)} <span class="set-state">· ${I.T(RESULT_LABEL[values[i]].en, RESULT_LABEL[values[i]].es)}</span></li>`)}</ol>
      ${finished === 0 ? html`<p role="status">${I.T("Do at least one activity first. A code with nothing finished is not useful to your teacher.", "Haga al menos una actividad primero. Un código sin nada terminado no le sirve a su docente.")}</p>` : ""}
      <div class="set-tag">
        <label for="set-tag">${I.T("Number or letters from your teacher (optional)", "Número o letras de su docente (opcional)")}</label><br />
        <input id="set-tag" type="text" maxlength="${MAX_TAG}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="set-tag-note" />
        <p class="fine" id="set-tag-note">${I.T("Do not type your name.", "No escriba su nombre.")}</p>
      </div>
      <p class="fine" id="set-code-label">${I.T("Your code (give this to your teacher):", "Su código (entréguelo a su docente):")}</p>
      <p class="set-code" id="set-code" aria-labelledby="set-code-label" translate="no" lang="en">${code}</p>
      <div class="set-actions">
        <button type="button" class="btn btn-primary" data-set-copy>${I.T("Copy my code", "Copiar mi código")}</button>
        ${firstOpen >= 0 ? html`<a class="btn" href="${playHref(set, registry, firstOpen)}">${I.T("Finish the rest", "Terminar el resto")}</a>` : ""}
      </div>
      <p class="set-note">${I.T("This code is a receipt that checks for typing mistakes. It is not a secret and it cannot prove who did the work. It holds no name and no answers, only which activities you finished and a rough result for each. Nothing was sent anywhere.", "Este código es un recibo que detecta errores al escribir. No es un secreto y no puede probar quién hizo el trabajo. No tiene nombre ni respuestas, solo qué actividades terminó y un resultado aproximado de cada una. No se envió nada a ningún lugar.")}</p>
    </section>`,
  };
}

export function mount(rootEl, ctx) {
  const h1 = rootEl.querySelector("h1");
  h1?.focus?.({ preventScroll: true });
  if (!current) return;
  const { set, registry } = current;
  const go = (reset) => {
    if (reset || !startOf(set.setId)) storage.set(START_KEY(set.setId), String(Date.now()));
    ctx.navigate(playHref(set, registry, 0));
  };
  rootEl.querySelector("[data-set-start]")?.addEventListener("click", () => go(false));
  rootEl.querySelector("[data-set-restart]")?.addEventListener("click", () => go(true));
  const out = rootEl.querySelector("#set-code");
  const tagInput = rootEl.querySelector("#set-tag");
  if (!out || !tagInput) return;
  const redraw = () => {
    const raw = tagInput.value;
    const tag = raw ? normalizeTag(raw) : "";
    out.textContent = encodeReceipt({ setId: set.setId, results: current.values, tag });
    tagInput.setAttribute("aria-invalid", String(Boolean(raw) && !tag));
  };
  tagInput.addEventListener("input", redraw);
  rootEl.querySelector("[data-set-copy]")?.addEventListener("click", async () => {
    if (await copyText(out.textContent)) announce(i18nFor(ctx).S("Code copied.", "Código copiado."));
  });
}

export function unmount() {
  current = null;
}
