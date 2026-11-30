// Sentence Lab revision tasks (/sentences/repair, /compare, /precise, /connectors): repair a run-on, comma splice or
// fragment; compare two versions of one idea; replace a vague word; explore the connector map. Every control is a
// button, radio or select (no drag), results go to a polite live region, and progress saves in the Sentence Lab state
// (src/lang/craft.js) through the same solved() record as the other tasks (src/views/sentences.js).
import { compareFor, preciseFor } from "../content/craft-sentences-revise.js";
import { repairFor } from "../content/craft-sentences-repair.js";
import { i18nFor } from "../i18n.js";
import { loadCraft, saveCraft } from "../lang/craft.js";
import { seededShuffle } from "../lang/craft-sentence.js";
import { assembleRepair, checkRepair } from "../lang/craft-sentence-repair.js";
import {
  CHANGE_TAGS,
  MEANING_CHOICES,
  checkCompare,
  checkPrecise,
  slotOf,
  withWord,
} from "../lang/craft-sentence-revise.js";
import { speak } from "../speech.js";
import { announce, ensureStylesheet, html, icon, raw } from "../util.js";
import {
  cardHTML,
  craftCrumbs,
  craftHref,
  levelPickerHTML,
  practiceNote,
  progressBar,
} from "./craft-ui.js";
import { MAP_WORDS, connectorMapHTML, mapPickerHTML } from "./sentences-map.js";
import { repairBody, repairResult, sayBtn, statusHTML } from "./sentences-repair.js";

export const REVISE_IDS = ["repair", "compare", "precise", "connectors"];
const PAGES = {
  repair: {
    en: "Repair run-ons and fragments",
    es: "Reparar oraciones pegadas y fragmentos",
    goal: [
      "Fix sentences that run together or stop too soon. There is more than one right way.",
      "Corrige oraciones que se pegan o que terminan antes de tiempo. Hay más de una forma correcta.",
    ],
    ico: "construction",
  },
  compare: {
    en: "Compare revisions",
    es: "Comparar revisiones",
    goal: [
      "Read two versions of one idea. Say what changed and why it matters.",
      "Lee dos versiones de una idea. Di qué cambió y por qué importa.",
    ],
    ico: "search",
  },
  precise: {
    en: "Replace vague words",
    es: "Cambiar palabras vagas",
    goal: [
      "Swap a vague word for an exact one that fits the sentence.",
      "Cambia una palabra vaga por una exacta que encaje en la oración.",
    ],
    ico: "words",
  },
  connectors: {
    en: "Connector map",
    es: "Mapa de conectores",
    goal: [
      "See how because, so, but, although, if, unless and after link two ideas.",
      "Mira cómo because, so, but, although, if, unless y after unen dos ideas.",
    ],
    ico: "grid",
  },
};
const listFor = (id, band) =>
  id === "repair"
    ? repairFor(band)
    : id === "compare"
      ? compareFor(band)
      : id === "precise"
        ? preciseFor(band)
        : [];
const fresh = (taskId) => ({
  taskId,
  order: "AB",
  word: "",
  place: "mid",
  mark: "",
  typed: "",
  result: null,
  tries: 0,
  hint: false,
  meaning: "",
  tags: [],
  frame: null,
  own: "",
  pick: "",
});
let rui = fresh("");
let map = "because";
const UNREVIEWED = [
  "Spanish not yet reviewed by a native speaker.",
  "Español aún no revisado por un hablante nativo.",
];

const posOf = (state, band, id, list) => {
  const key = `${band}:${id}`;
  let pos = state.sentences.pos?.[key];
  if (pos == null) pos = list.findIndex((t) => !state.sentences.tasks[t.id]?.ok);
  return Math.min(Math.max(pos, 0), Math.max(list.length - 1, 0));
};
/** The task the page is showing, or null on the connector page. */
export function reviseCurrent(ctx, id) {
  const list = listFor(id, ctx.band);
  if (!list.length) return null;
  const pos = posOf(loadCraft(), ctx.band, id, list);
  return { task: list[pos], pos, list, key: `${ctx.band}:${id}` };
}

// ── compare ──────────────────────────────────────────────────────────────────
function compareBody(I, task) {
  const solved = rui.result?.ok;
  const dis = solved ? raw("disabled") : "";
  const frames = seededShuffle(
    task.frames.map((f, i) => ({ ...f, i })),
    task.id,
  );
  return html`<p class="cs-prompt">
      <strong
        >${I.T("Compare the two versions. What changed, and why does it matter?", "Compara las dos versiones. ¿Qué cambió y por qué importa?")}</strong
      >
    </p>
    <div class="cs-compare">
      ${[task.v1, task.v2].map(
        (v, k) =>
          html`<section
            class="cs-version"
            aria-label="${I.S(`Version ${k + 1}`, `Versión ${k + 1}`)}"
          >
            <h3>${I.T(`Version ${k + 1}`, `Versión ${k + 1}`)}</h3>
            <p lang="en">${v}</p>
            ${sayBtn(I, v)}
          </section>`,
      )}
    </div>
    <fieldset class="cs-build" ${dis}>
      <legend>${I.T("1. How does the meaning change?", "1. ¿Cómo cambia el significado?")}</legend>
      ${Object.entries(MEANING_CHOICES).map(
        ([k, label]) =>
          html`<label class="cs-radio"
            ><input
              type="radio"
              name="sl-meaning"
              value="${k}"
              data-rv-meaning="${k}"
              ${rui.meaning === k ? raw("checked") : ""}
            />
            <span>${I.TO(label)}</span></label
          >`,
      )}
    </fieldset>
    <fieldset class="cs-build" ${dis}>
      <legend>
        ${I.T("2. What changed? Choose every change you see.", "2. ¿Qué cambió? Elige todos los cambios que veas.")}
      </legend>
      <div class="cs-opts">
        ${Object.entries(CHANGE_TAGS).map(
          ([k, t]) =>
            html`<button
              type="button"
              class="cat-chip cs-opt"
              data-rv-tag="${k}"
              aria-pressed="${rui.tags.includes(k)}"
            >
              ${I.TO(t.name)}
            </button>`,
        )}
      </div>
    </fieldset>
    <fieldset class="cs-build" ${dis}>
      <legend>
        ${I.T("3. Choose the because, but, or so sentence that explains the change.", "3. Elige la oración con because, but o so que explica el cambio.")}
      </legend>
      <div class="cs-opts">
        ${frames.map(
          (f) =>
            html`<button
              type="button"
              class="cat-chip cs-opt"
              data-rv-frame="${f.i}"
              aria-pressed="${rui.frame === f.i}"
              lang="en"
            >
              ${f.text}
            </button>`,
        )}
      </div>
      <label class="cs-build-row"
        ><span class="fine"
          >${I.T("Write your own sentence too (saved on this device, not checked):", "Escribe también tu propia oración (se guarda en este dispositivo, no se revisa):")}</span
        >
        <textarea data-rv-own rows="2" lang="en" maxlength="400">${rui.own}</textarea>
      </label>
    </fieldset>
    <p class="fine">
      ${icon("info")}
      ${I.T("This check compares your choices with the changes the authors tagged. It does not grade your writing.", "Esta revisión compara tus elecciones con los cambios que marcaron los autores. No califica tu escritura.")}
    </p>
    <p class="row-actions no-print">
      <button type="button" class="btn btn-primary" data-rv-check ${dis}>
        ${icon("check")} ${I.T("Check", "Revisar")}
      </button>
      <button type="button" class="ghost" data-rv-hint aria-expanded="${rui.hint}">
        ${icon("bulb")}
        ${I.T("Show me how joining words work", "Muéstrame cómo funcionan las palabras que unen")}
      </button>
    </p>
    ${rui.hint ? html`<div class="cs-map-hint">${connectorMapHTML(I, "because")}${connectorMapHTML(I, "although")}</div>` : ""}`;
}
function compareResult(I, task) {
  const r = rui.result;
  if (!r) return "";
  if (!r.ok)
    return statusHTML(
      I,
      r.fix || { en: "Choose one sentence in part 3.", es: "Elige una oración en la parte 3." },
    );
  return html`<div class="cs-result">
    <p class="cs-win">${icon("check")} ${I.T("You named the change.", "Nombraste el cambio.")}</p>
    <ul class="cs-from">
      ${task.changes.map((t) => html`<li>${I.TO(CHANGE_TAGS[t].name)}</li>`)}
    </ul>
  </div>`;
}

// ── precise words ────────────────────────────────────────────────────────────
function preciseBody(I, task) {
  const slot = slotOf(task.s);
  const r = rui.result;
  const solved = r?.ok;
  const words = seededShuffle(
    [...task.ok, ...task.no].map((w) => w.word),
    task.id,
  );
  return html`<p class="cs-prompt">
      <strong
        >${I.T("The marked word is vague. Choose a more exact word that fits this sentence.", "La palabra marcada es vaga. Elige una palabra más exacta que encaje en esta oración.")}</strong
      >
    </p>
    <p class="cs-spot" lang="en">
      ${slot.before}<mark class="cs-vague">${solved ? rui.pick : slot.vague}</mark>${slot.after}
    </p>
    ${sayBtn(I, solved ? withWord(task.s, rui.pick) : withWord(task.s, slot.vague))}
    <div class="cs-opts" role="group" aria-label="${I.S("Word choices", "Opciones de palabras")}">
      ${words.map(
        (w) =>
          html`<button
            type="button"
            class="cat-chip cs-opt ${solved && w === rui.pick ? "is-right" : ""} ${!solved && rui.pick === w ? "is-wrong" : ""}"
            data-rv-pick="${w}"
            aria-pressed="${rui.pick === w}"
            lang="en"
            ${solved ? raw("disabled") : ""}
          >
            ${w}
          </button>`,
      )}
    </div>`;
}
function preciseResult(I) {
  const r = rui.result;
  if (!r) return "";
  if (!r.ok)
    return html`<p class="cs-next">
      ${icon("arrow-right")} <strong lang="en">${rui.pick}</strong>: ${I.TO(r.note)}
      ${I.T("Try another word.", "Prueba otra palabra.")}
    </p>`;
  return html`<div class="cs-result">
    <p class="cs-win">${icon("check")} <strong lang="en">${rui.pick}</strong>: ${I.TO(r.note)}</p>
    ${
      r.others.length
        ? html`<p>${I.T("These also fit:", "Estas también encajan:")}</p>
            <ul class="cs-from">
              ${r.others.map((w) => html`<li><strong lang="en">${w.word}</strong>: ${I.TO(w.note)}</li>`)}
            </ul>`
        : ""
    }
  </div>`;
}

// ── pages ────────────────────────────────────────────────────────────────────
export function reviseHubHTML(I, band, state) {
  return html`<section class="task-group" aria-labelledby="sl-revise">
    <header>
      <h2 id="sl-revise">
        ${icon("construction")} ${I.T("Revise and repair", "Revisar y reparar")}
      </h2>
      <p class="fine">
        ${I.T("Fix run-ons, compare versions, choose exact words, and see how joining words work.", "Corrige oraciones pegadas, compara versiones, elige palabras exactas y mira cómo funcionan las palabras que unen.")}
      </p>
    </header>
    <div class="task-grid">
      ${REVISE_IDS.map((id) => {
        const p = PAGES[id];
        const list = listFor(id, band);
        const d = list.filter((t) => state.sentences.tasks[t.id]?.ok).length;
        return cardHTML({
          href: craftHref("sentences", band, id),
          title: I.S(p.en, p.es),
          ico: p.ico,
          kind: list.length
            ? I.T(`${list.length} tasks`, `${list.length} tareas`)
            : I.T("Visual guide", "Guía visual"),
          desc: I.T(...p.goal),
          done: d ? I.S(`${d} of ${list.length}`, `${d} de ${list.length}`) : "",
        });
      })}
    </div>
  </section>`;
}

function connectorsHTML(I) {
  return html`<section class="panel" aria-labelledby="sl-map-h">
    <h2 id="sl-map-h">${I.T("Choose a joining word", "Elige una palabra que une")}</h2>
    ${mapPickerHTML(I, MAP_WORDS, map)}
    <div aria-live="polite">${connectorMapHTML(I, map)}</div>
  </section>`;
}

export function revisePageHTML(ctx, I, id) {
  ensureStylesheet("sentences-lab.css");
  const p = PAGES[id];
  const state = loadCraft();
  const head = (extra) =>
    html`<header class="act-head">
      <p class="act-context">
        ${icon("writing")} ${I.T("Sentence Lab", "Laboratorio de oraciones")}
      </p>
      <h1 tabindex="-1">${I.T(p.en, p.es)}</h1>
      <p class="lead">${I.T(...p.goal)}</p>
      ${I.spanish || I.bilingual ? html`<p class="fine">${I.T(...UNREVIEWED)}</p>` : ""} ${extra}
    </header>`;
  const crumbs = craftCrumbs(I, "sentences", ctx.band, I.S(p.en, p.es));
  if (id === "connectors")
    return html`${crumbs}
      <article class="cs-page cs-sentences activity d-writing">
        ${head("")} ${connectorsHTML(I)} ${practiceNote(I)}
      </article>`;
  const cur = reviseCurrent(ctx, id);
  const { task, pos, list } = cur;
  if (rui.taskId !== task.id) rui = fresh(task.id);
  const d = list.filter((t) => state.sentences.tasks[t.id]?.ok).length;
  const body =
    id === "repair"
      ? html`${repairBody(I, task, ctx.band, state.level, rui)}${html`<div role="status" aria-live="polite">${repairResult(I, task, rui)}</div>`}`
      : id === "compare"
        ? html`${compareBody(I, task)}
            <div role="status" aria-live="polite">${compareResult(I, task)}</div>`
        : html`${preciseBody(I, task)}
            <div role="status" aria-live="polite">${preciseResult(I)}</div>`;
  const solved = rui.result?.ok;
  const last = pos >= list.length - 1;
  return html`${crumbs}
    <article class="cs-page cs-sentences activity d-writing">
      ${head(
        html`<p class="fine">
          ${I.T(`Task ${pos + 1} of ${list.length} · ${d} done`, `Tarea ${pos + 1} de ${list.length} · ${d} hechas`)}
          ${progressBar(d, list.length, I.S("Tasks done", "Tareas hechas"))}
        </p>`,
      )}
      ${levelPickerHTML(I, state.level, "sentences")}
      <section class="panel cs-task" aria-labelledby="sl-task">
        <h2 id="sl-task" tabindex="-1">
          <span class="tag">${I.T(p.en, p.es)}</span> ${I.T(`Task ${pos + 1}`, `Tarea ${pos + 1}`)}
          · <span class="fine">${task.subject}, ${I.T("grade", "grado")} ${task.grade}</span>
        </h2>
        ${body}
        ${solved ? html`<p class="row-actions no-print">${last ? html`<a class="btn btn-primary" href="${craftHref("sentences", ctx.band)}">${I.T("Finish", "Terminar")}</a>` : html`<button type="button" class="btn btn-primary" data-rv-go="${pos + 1}">${I.T("Next task", "Siguiente tarea")} ${icon("arrow-right")}</button>`}</p>` : ""}
      </section>
      <p class="row-actions no-print">
        ${pos > 0 ? html`<button type="button" class="ghost" data-rv-go="${pos - 1}">${icon("arrow-left")} ${I.T("Previous task", "Tarea anterior")}</button>` : ""}${!last && !solved ? html`<button type="button" class="ghost" data-rv-go="${pos + 1}">${I.T("Skip for now", "Saltar por ahora")} ${icon("arrow-right")}</button>` : ""}
      </p>
      ${practiceNote(I)}
    </article>`;
}

// ── actions ──────────────────────────────────────────────────────────────────
/** Keeps the page on a task just solved, so its result can be read before moving on. */
function stay(cur) {
  const state = loadCraft();
  (state.sentences.pos ||= {})[cur.key] = cur.pos;
  saveCraft(state);
}
function check(ctx, id, cur, record) {
  const I = i18nFor(ctx);
  const task = cur.task;
  let res;
  if (id === "repair") res = checkRepair(task, rui.typed.trim() || assembleRepair(task, rui));
  else if (id === "compare")
    res = checkCompare(task, { meaning: rui.meaning, tags: rui.tags, frame: rui.frame });
  else return;
  if (!res.ok && !res.unchecked) rui.tries += 1;
  rui.result = res;
  if (res.ok) {
    stay(cur);
    record(ctx, task, loadCraft().level, id, { tries: rui.tries, hint: rui.hint, own: rui.own });
    announce(I.S("Correct.", "Correcto."));
  } else
    announce(I.S("Not yet. Read the next step.", "Todavía no. Lee el siguiente paso."), {
      toast: false,
    });
}

/** Click handling for the revision pages. `record(ctx, task, level, scope, meta)` saves a solved task. */
export function reviseClick(e, ctx, id, record) {
  const hit = (sel) => e.target.closest?.(sel);
  let b;
  if ((b = hit("[data-rv-say]"))) {
    speak(b.dataset.rvSay, { lang: "en-US", rate: ctx.prefs?.rate || 0.9 });
    return true;
  }
  if ((b = hit("[data-rv-map]"))) {
    map = b.dataset.rvMap;
    ctx.rerender();
    return true;
  }
  const cur = reviseCurrent(ctx, id);
  if (!cur) return false;
  if (rui.taskId !== cur.task.id) rui = fresh(cur.task.id);
  const solved = rui.result?.ok;
  if ((b = hit("[data-rv-go]"))) {
    const state = loadCraft();
    (state.sentences.pos ||= {})[cur.key] = Number(b.dataset.rvGo);
    saveCraft(state);
    rui = fresh("");
    ctx.rerender()?.then?.(() => document.querySelector("#sl-task")?.focus());
    return true;
  }
  if (hit("[data-rv-hint]")) rui.hint = !rui.hint;
  else if (hit("[data-rv-check]") && !solved) check(ctx, id, cur, record);
  else if ((b = hit("[data-rv-tag]")) && !solved) {
    const t = b.dataset.rvTag;
    rui.tags = rui.tags.includes(t) ? rui.tags.filter((x) => x !== t) : [...rui.tags, t];
    rui.result = null;
  } else if ((b = hit("[data-rv-frame]")) && !solved) {
    rui.frame = Number(b.dataset.rvFrame);
    rui.result = null;
  } else if ((b = hit("[data-rv-pick]")) && !solved) {
    rui.pick = b.dataset.rvPick;
    const res = checkPrecise(cur.task, rui.pick);
    if (!res.ok) rui.tries += 1;
    rui.result = res;
    if (res.ok) {
      stay(cur);
      record(ctx, cur.task, loadCraft().level, id, { tries: rui.tries, hint: rui.hint });
    }
    announce(i18nFor(ctx).S(res.ok ? "Correct." : "Not yet.", res.ok ? "Correcto." : "Todavía no."), {
      toast: false,
    });
  } else return false;
  ctx.rerender();
  return true;
}

/** Selects and radios: the builder updates the preview sentence. */
export function reviseChange(e, ctx) {
  const t = e.target;
  if (
    !t?.matches?.(
      "[data-rv-order], [data-rv-place], [data-rv-word], [data-rv-mark], [data-rv-meaning]",
    )
  )
    return false;
  if (rui.result?.ok) return true;
  if (t.matches("[data-rv-order]")) rui.order = t.value;
  else if (t.matches("[data-rv-place]")) rui.place = t.value;
  else if (t.matches("[data-rv-word]")) rui.word = t.value;
  else if (t.matches("[data-rv-mark]")) rui.mark = t.value;
  else rui.meaning = t.value;
  rui.result = null;
  ctx.rerender();
  return true;
}
/** Typing is kept without re-rendering, so the caret stays put. */
export function reviseInput(e) {
  const t = e.target;
  if (t?.matches?.("[data-rv-text]")) {
    rui.typed = t.value.slice(0, 600);
    const cur = rui.typed.trim();
    const out = document.querySelector(".cs-preview strong");
    if (out && cur) out.textContent = cur;
  }
  else if (t?.matches?.("[data-rv-own]")) rui.own = t.value.slice(0, 400);
  else return false;
  return true;
}
export const reviseReset = () => {
  rui = fresh("");
};
