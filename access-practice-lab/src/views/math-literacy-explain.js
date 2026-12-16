// Math Literacy Studio: Represent & Explain (student activity).
//
//   /math-literacy/explain            the five tasks
//   /math-literacy/explain/<taskId>   one task: change a model with buttons, check it, then explain it in writing
//
// The mathematics and the language check live in src/mls/explain-model.js (tested); drawings in explain-visuals.js.
// The learner's support choice, problem, model state and drafts are saved on this device only
// (localStorage key accessPracticeLab:v1:mls-explain). Nothing is timed, nothing is sent, a miss never shows the answer.
import {
  announceFeedback,
  directionsCardHTML,
  feedbackPanelHTML,
  hintLadderHTML,
  wireHintLadders,
} from "../activity-kit.js";
import { i18nFor } from "../i18n.js";
import * as M from "../mls/explain-model.js";
import { CONNECTIVE_SETS, EXPAND, TASKS, taskById } from "../mls/explain-tasks.js";
import { svgFor } from "../mls/explain-visuals.js";
import { SPANISH_NOTE } from "../mls/lang.js";
import { announce, ensureStylesheet, html, icon, raw, storage, toHtml } from "../util.js";

const KEY = "accessPracticeLab:v1:mls-explain";
const LEVEL_TEXT = {
  "1-2": [
    "Most support",
    "Más apoyo",
    "Word cards, a starter sentence and frames.",
    "Tarjetas de palabras, una oración inicial y marcos.",
  ],
  "3-4": [
    "Some support",
    "Algo de apoyo",
    "A word list and longer frames.",
    "Una lista de palabras y marcos más largos.",
  ],
  "5-6": [
    "Light support",
    "Poco apoyo",
    "One starter. You write the rest.",
    "Un inicio. Tú escribes el resto.",
  ],
};

/* ------------------------------------------------------------------------------------------------ device store */
let mem = null;
function load() {
  if (mem) return mem;
  let v = null;
  try {
    v = JSON.parse(storage.get(KEY) || "null");
  } catch {
    v = null;
  }
  mem = {
    v: 1,
    level: M.cleanLevel(v?.level),
    es: typeof v?.es === "boolean" ? v.es : null,
    progress: {
      good: Object.fromEntries(
        M.LEVELS.map((l) => [l, Number.isInteger(v?.progress?.good?.[l]) ? v.progress.good[l] : 0]),
      ),
    },
    tasks: v?.tasks && typeof v.tasks === "object" ? v.tasks : {},
  };
  return mem;
}
const save = () => storage.set(KEY, JSON.stringify(mem));
/** One task's saved record, cleaned for the current task data. */
function rec(task) {
  const st = load();
  const r = st.tasks[task.id] || {};
  const inst =
    Number.isInteger(r.inst) && r.inst >= 0 && r.inst < task.instances.length ? r.inst : 0;
  const x = task.instances[inst];
  const out = {
    inst,
    state: M.cleanState(task, x, r.state),
    draft: typeof r.draft === "string" ? r.draft.slice(0, 2000) : "",
    solved: r.solved === true,
    result: r.result === "right" || r.result === "notyet" ? r.result : null,
    miss: typeof r.miss === "string" ? r.miss : null,
    hints: Number.isInteger(r.hints) ? Math.min(3, Math.max(0, r.hints)) : 0,
    lang: r.lang === true,
    counted: typeof r.counted === "string" ? r.counted : "",
  };
  st.tasks[task.id] = out;
  return out;
}
const showEs = (I) => (load().es == null ? I.mode !== "en" : load().es);

/* ------------------------------------------------------------------------------------------------ pieces */
const ctlHTML = (I, task, x, s) =>
  M.kindOf(task)
    .controls(x)
    .map((c) => {
      const name = I.S(c.label.en, c.label.es);
      return html`<div class="mle-ctl" role="group" aria-label="${name}">
        <span class="mle-ctl-name">${I.TO(c.label)}</span>
        <button
          type="button"
          class="btn btn-secondary mle-step"
          data-mle-step="${c.key}"
          data-d="-1"
          data-mle-focus="${c.key}-"
          aria-label="${I.S(`Less: ${c.label.en}`, `Menos: ${c.label.es}`)}"
          ${s[c.key] <= c.min ? raw("disabled") : ""}
        >
          −
        </button>
        <output class="mle-val" aria-live="off">${s[c.key]}</output>
        <button
          type="button"
          class="btn btn-secondary mle-step"
          data-mle-step="${c.key}"
          data-d="1"
          data-mle-focus="${c.key}+"
          aria-label="${I.S(`More: ${c.label.en}`, `Más: ${c.label.es}`)}"
          ${s[c.key] >= c.max ? raw("disabled") : ""}
        >
          +
        </button>
      </div>`;
    });

function processControls(I, x, s) {
  const steps = [
    [`Step 1: find the cost of 1 ${x.one.en}.`, `Paso 1: encuentra el costo de 1 ${x.one.es}.`],
    [
      `Step 2: find the cost of ${x.m} ${x.item.en}.`,
      `Paso 2: encuentra el costo de ${x.m} ${x.item.es}.`,
    ],
  ];
  return M.PROCESS_OPS.map(
    (ops, i) =>
      html`<fieldset class="mle-opset">
        <legend>${I.T(...steps[i])}</legend>
        <div class="mle-choices">
          ${ops.map(
            (o) =>
              html`<button
                type="button"
                class="btn btn-secondary mle-choice"
                data-mle-op="${i}:${o.id}"
                data-mle-focus="op${i}${o.id}"
                aria-pressed="${String(s.ops[i] === o.id)}"
                ${i === 1 && !s.ops[0] ? raw("disabled") : ""}
              >
                ${M.KINDS.process.opLabel(x, o.id)}
              </button>`,
          )}
        </div>
      </fieldset>`,
  );
}

function mistakeControls(I, x, s) {
  const w = M.workedSteps(x);
  return html`<ol
      class="mle-worked"
      aria-label="${I.S("One step in this answer is wrong. Choose the wrong step.", "Un paso de esta respuesta está mal. Elige el paso equivocado.")}"
    >
      ${w.steps.map(
        (st, i) =>
          html`<li>
            <button
              type="button"
              class="mle-stepbtn"
              data-mle-pick="${i}"
              data-mle-focus="pick${i}"
              aria-pressed="${String(s.picked === i)}"
            >
              <span class="mle-stepno">${I.T(`Step ${i + 1}`, `Paso ${i + 1}`)}</span>
              <span>${I.TO(st)}</span>
              ${s.picked === i ? html`<span class="mle-mark">${icon("flag")} ${I.T("marked", "marcado")}</span>` : ""}
            </button>
          </li>`,
      )}
    </ol>
    ${
      s.picked == null
        ? ""
        : html`<fieldset class="mle-opset">
            <legend>
              ${I.T(`Choose the correct value for step ${s.picked + 1}.`, `Elige el valor correcto para el paso ${s.picked + 1}.`)}
            </legend>
            <div class="mle-choices">
              ${w.options.map((o) => html`<button type="button" class="btn btn-secondary mle-choice" data-mle-fix="${o}" data-mle-focus="fix${o}" aria-pressed="${String(s.fix === o)}">${o}</button>`)}
            </div>
          </fieldset>`
    }`;
}

function figureHTML(I, task, x, s) {
  const L = I.mode === "es" ? "es" : "en";
  const svg = svgFor(task, x, s, L);
  const desc = M.kindOf(task).describe(x, s);
  const descHTML = html`<p class="mle-desc" data-mle-desc>
    <span class="visually-hidden"
      >${I.T("What the drawing shows:", "Lo que muestra el dibujo:")} </span
    >${I.TO(desc)}
  </p>`;
  if (task.kind === "strategies") {
    const ev = M.KINDS.strategies.evaluate(x, s);
    const [uc, kc] = ctlHTML(I, task, x, s);
    return html`<div class="mle-two">
        <section class="mle-col" aria-labelledby="mle-s1">
          <h3 id="mle-s1">${I.T("Strategy A: unit rate", "Estrategia A: tasa unitaria")}</h3>
          <div class="mle-svg" aria-hidden="true">${raw(svg.left)}</div>
          ${uc}
          <p class="mle-ans">
            ${I.T(`${x.m} ${x.item.en} cost ${x.m} × $${s.unit} = $${ev.unitAnswer}`, `${x.m} ${x.item.es} cuestan ${x.m} × $${s.unit} = $${ev.unitAnswer}`)}
          </p>
        </section>
        <section class="mle-col" aria-labelledby="mle-s2">
          <h3 id="mle-s2">${I.T("Strategy B: ratio table", "Estrategia B: tabla de razones")}</h3>
          <div class="mle-svg" aria-hidden="true">${raw(svg.right)}</div>
          ${kc}
          <p class="mle-ans">
            ${I.T(`${x.n * s.k} ${x.item.en} cost $${ev.tableAnswer}`, `${x.n * s.k} ${x.item.es} cuestan $${ev.tableAnswer}`)}
          </p>
        </section>
      </div>
      ${descHTML}`;
  }
  if (task.kind === "misconception") return html`${mistakeControls(I, x, s)}${descHTML}`;
  return html`<div class="mle-svg" aria-hidden="true">${raw(svg.main)}</div>
    ${descHTML}
    <div class="mle-ctls">
      ${task.kind === "process" ? processControls(I, x, s) : ctlHTML(I, task, x, s)}
    </div>`;
}

function feedbackHTML(I, task, x, r) {
  if (!r.result) return "";
  if (r.result === "right")
    return feedbackPanelHTML(I, {
      status: "right",
      why: I.T("Your model matches the problem.", "Tu modelo coincide con el problema."),
      next: I.T("Now explain it in writing below.", "Ahora explícalo por escrito abajo."),
    });
  const ev = M.kindOf(task).evaluate(x, r.state);
  if (!ev.why) return "";
  return html`${feedbackPanelHTML(I, { status: "notyet", why: I.TO(ev.why.msg), next: I.T("Change the model and check again.", "Cambia el modelo y revisa otra vez.") })}
  ${hintLadderHTML(
    I,
    ev.why.hints.map((h) => I.TO(h)),
    { used: r.hints },
  )}`;
}

function repHTML(I, task, r) {
  const x = task.instances[r.inst];
  return html`<h2 class="mle-h2" tabindex="-1" data-mle-focus="problem">
      ${I.T(`Problem ${r.inst + 1} of ${task.instances.length}`, `Problema ${r.inst + 1} de ${task.instances.length}`)}
    </h2>
    <p class="mle-story">${I.TO(task.story(x))}</p>
    ${figureHTML(I, task, x, r.state)}
    <div class="mle-actions">
      <button type="button" class="btn btn-primary" data-mle-check data-mle-focus="check">
        ${icon("check")} ${I.T("Check my model", "Revisar mi modelo")}
      </button>
      <button type="button" class="btn btn-secondary" data-mle-new data-mle-focus="new">
        ${icon("retry")} ${I.T("New problem", "Problema nuevo")}
      </button>
    </div>
    <div data-mle-feedback>${feedbackHTML(I, task, x, r)}</div>`;
}

/* ------------------------------------------------------------------------------------------------ language */
function supportHTML(I, task) {
  const st = load();
  const offer = M.fadeOffer(st.progress, st.level);
  return html`<h2 class="mle-h2">${I.T("Your support choice", "Tu elección de apoyo")}</h2>
    <p class="fine">
      ${I.T("Pick how much writing help you want. You can change it any time.", "Elige cuánta ayuda quieres para escribir. Puedes cambiarla cuando quieras.")}
    </p>
    <div class="mle-levels" role="group" aria-label="${I.S("Support choice", "Elección de apoyo")}">
      ${M.LEVELS.map((l) => {
        const [en, es, den, des] = LEVEL_TEXT[l];
        return html`<button
          type="button"
          class="btn btn-secondary mle-level"
          data-mle-level="${l}"
          data-mle-focus="lv${l}"
          aria-pressed="${String(st.level === l)}"
        >
          <strong>${I.T(en, es)}</strong><span>${I.T(den, des)}</span>
        </button>`;
      })}
    </div>
    <label class="mle-es"
      ><input type="checkbox" data-mle-es ${showEs(I) ? raw("checked") : ""} />
      ${I.T("Show Spanish help", "Mostrar ayuda en español")}</label
    >
    ${
      offer
        ? html`<p class="mle-offer" role="status">
            ${icon("star")}
            ${I.T(`You wrote ${M.GOOD_TO_FADE} full explanations with this help. Do you want to try less help?`, `Escribiste ${M.GOOD_TO_FADE} explicaciones completas con esta ayuda. ¿Quieres probar con menos ayuda?`)}
            <button
              type="button"
              class="btn small"
              data-mle-level="${offer}"
              data-mle-focus="offer"
            >
              ${I.T(`Try ${LEVEL_TEXT[offer][0].toLowerCase()}`, `Probar ${LEVEL_TEXT[offer][1].toLowerCase()}`)}
            </button>
          </p>`
        : ""
    }`;
}

const gloss = (on, es) => (on && es ? html` <span class="mle-gloss" lang="es">${es}</span>` : "");
const insertBtn = (text, label, extra = "") =>
  html`<button type="button" class="mle-chip" data-mle-insert="${text}" aria-label="${label}">
    ${extra}${text}
  </button>`;

function scaffoldsHTML(I, task) {
  const level = load().level;
  const es = showEs(I);
  const L = task.lang;
  const add = (t) => I.S(`Add "${t}" to your writing`, `Agregar "${t}" a tu texto`);
  const bank =
    level === "5-6"
      ? ""
      : html`<div class="mle-bank">
          <h3>${I.T("Word bank", "Banco de palabras")}</h3>
          <ul class="${level === "1-2" ? "mle-cards" : "mle-words"}" role="list">
            ${L.bank.map((b) => html`<li>${level === "1-2" ? html`<span class="mle-pic" aria-hidden="true">${b.pic}</span>` : ""}${insertBtn(b.en, add(b.en))}${gloss(es, b.es)}</li>`)}
          </ul>
        </div>`;
  const kernel =
    level === "1-2"
      ? html`<div class="mle-kernel">
          <h3>${I.T("Start small, then add", "Empieza corto y luego agrega")}</h3>
          <p class="mle-frame">${insertBtn(L.kernel, add(L.kernel))}</p>
          <ul class="mle-expand">
            ${EXPAND.map((e) => html`<li>${I.TO(e)}</li>`)}
          </ul>
        </div>`
      : "";
  const frames = html`<div class="mle-frames">
    <h3>
      ${level === "5-6" ? I.T("Starter", "Inicio") : I.T("Sentence frames", "Marcos de oraciones")}
    </h3>
    <ul role="list">
      ${L.frames[level].map((f) => html`<li>${insertBtn(f, add(f))}</li>`)}
    </ul>
  </div>`;
  const conn = html`<div class="mle-conn">
    <h3>${I.T("Connecting words", "Palabras para conectar")}</h3>
    <ul class="mle-words" role="list">
      ${CONNECTIVE_SETS[level].map((c) => html`<li>${insertBtn(c, add(c))}</li>`)}
    </ul>
  </div>`;
  return html`${bank}${kernel}${frames}${
    level === "5-6"
      ? html`<details class="mle-more">
          <summary>${I.T("Connecting words", "Palabras para conectar")}</summary>
          ${conn}
        </details>`
      : conn
  }
  ${es ? html`<p class="fine mle-note">${SPANISH_NOTE}</p>` : ""}`;
}

const CHECK_TEXT = {
  number: [
    ["You used a number from the problem", "Usaste un número del problema"],
    ["Use a number from the problem", "Usa un número del problema"],
  ],
  "math-word": [
    ["You used a math word", "Usaste una palabra de matemáticas"],
    ["Use a math word from the word bank", "Usa una palabra de matemáticas del banco"],
  ],
  connective: [
    ["You used a connecting word", "Usaste una palabra para conectar"],
    [
      "Use a connecting word, like because or so",
      "Usa una palabra para conectar, como because o so",
    ],
  ],
  quantities: [
    ["You named both quantities", "Nombraste las dos cantidades"],
    ["Name both quantities", "Nombra las dos cantidades"],
  ],
};
function checklistHTML(I, res) {
  if (!res) return "";
  if (res.empty)
    return html`<p class="mle-check-empty">
      ${I.T("Write your explanation first.", "Primero escribe tu explicación.")}
    </p>`;
  return html`<h3>${I.T("What your writing shows", "Lo que muestra tu texto")}</h3>
    <ul class="mle-checklist" role="list">
      ${res.items.map((it) => {
        const [yes, no] = CHECK_TEXT[it.id];
        const found = it.id === "quantities" ? (it.met ? it.found : it.missing) : it.found;
        return html`<li class="${it.met ? "is-met" : "is-open"}">
          <span class="mle-tick" aria-hidden="true">${it.met ? "✓" : "○"}</span>
          <span
            ><strong>${it.met ? I.T("Yes:", "Sí:") : I.T("Not yet:", "Todavía no:")}</strong>
            ${it.met ? I.T(...yes) : I.T(...no)}${found?.length ? html` <span class="mle-found">(${it.id === "quantities" && !it.met ? I.T("missing: ", "falta: ") : ""}${found.join(", ")})</span>` : ""}</span
          >
        </li>`;
      })}
    </ul>
    <p class="fine">
      ${I.T("This list only looks for numbers and words. It does not grade your ideas. Read your explanation to a partner or your teacher.", "Esta lista solo busca números y palabras. No califica tus ideas. Lee tu explicación a un compañero o a tu maestro.")}
    </p>`;
}

function langHTML(I, task, r) {
  if (!r.solved)
    return html`<h2 class="mle-h2">${I.T("Explain", "Explica")}</h2>
      <p>
        ${I.T("Check your model first. Then you will explain it in writing.", "Primero revisa tu modelo. Después lo explicarás por escrito.")}
      </p>`;
  return html`<h2 class="mle-h2">${I.T("Explain", "Explica")}</h2>
    <p class="mle-prompt"><strong>${I.TO(task.lang.prompt)}</strong></p>
    <div class="mle-scaffolds" data-mle-scaffolds>${scaffoldsHTML(I, task)}</div>
    <label class="mle-label" for="mle-text"
      >${I.T("Your explanation (in English)", "Tu explicación (en inglés)")}</label
    >
    <textarea
      id="mle-text"
      class="lp-control mle-text"
      rows="5"
      maxlength="2000"
      data-mle-text
      spellcheck="true"
    >
${r.draft}</textarea>
    <p class="fine">
      ${I.T("Your writing is saved on this device only.", "Tu texto se guarda solo en este dispositivo.")}
    </p>
    <button type="button" class="btn btn-primary" data-mle-langcheck data-mle-focus="langcheck">
      ${icon("check")} ${I.T("Check my writing", "Revisar mi texto")}
    </button>
    <div data-mle-checklist>
      ${r.lang ? checklistHTML(I, M.languageCheck(r.draft, M.kindOf(task).facts(task.instances[r.inst], r.state))) : ""}
    </div>`;
}

/* ------------------------------------------------------------------------------------------------ pages */
function hubHTML(I, h) {
  const st = load();
  return html`${h.crumbs(I, ["Represent & Explain", null])}
    <header class="panel mle-head">
      <p class="eyebrow">
        ${I.T("Student activity · Math Literacy Studio", "Actividad para estudiantes · Math Literacy Studio")}
      </p>
      <h1 tabindex="-1">${I.T("Represent & Explain", "Representa y explica")}</h1>
      <p class="lead">
        ${I.T("Use the buttons to change the model. Check it. Then explain it in your own words.", "Usa los botones para cambiar el modelo. Revísalo. Luego explícalo con tus propias palabras.")}
      </p>
      <p class="fine">
        ${I.T("No timer and no score. Your work stays on this device.", "Sin reloj y sin puntaje. Tu trabajo se queda en este dispositivo.")}
      </p>
    </header>
    <ul class="mle-hub" role="list">
      ${TASKS.map((t) => {
        const r = st.tasks[t.id];
        const status = r?.solved
          ? I.T("Model checked", "Modelo revisado")
          : r
            ? I.T("Started", "Empezado")
            : I.T("New", "Nuevo");
        return html`<li class="card mle-card">
          <h2><a href="${h.mh(`explain/${t.id}`)}">${I.TO(t.title)}</a></h2>
          <p>${I.TO(t.blurb)}</p>
          <p class="fine">${I.T(`Grade ${t.grade}`, `Grado ${t.grade}`)} · ${status}</p>
        </li>`;
      })}
    </ul>
    ${h.backLink()}`;
}

function taskHTML(I, task, h) {
  const r = rec(task);
  return html`${h.crumbs(I, ["Represent & Explain", h.mh("explain")], [I.S(task.title.en, task.title.es), null])}
    <header class="panel mle-head">
      <p class="eyebrow">
        ${I.T("Represent & Explain", "Representa y explica")} ·
        ${I.T(`Grade ${task.grade}`, `Grado ${task.grade}`)}
      </p>
      <h1 tabindex="-1">${I.TO(task.title)}</h1>
    </header>
    ${directionsCardHTML(I, {
      learning: I.TO(task.learning),
      doThis: I.TO(task.job),
      how: [
        I.T("Use the buttons to change the model.", "Usa los botones para cambiar el modelo."),
        I.T("Press Check my model.", "Presiona Revisar mi modelo."),
        I.T("Write your explanation and check it.", "Escribe tu explicación y revísala."),
      ],
      success: I.T(
        "Your model matches the problem! You used numbers, math words and a joining word.",
        "¡Tu modelo coincide con el problema! Usaste números, palabras de matemáticas y una palabra que une.",
      ),
      say: I.S(task.job.en, task.job.es),
    })}
    <div class="mle-task" data-mle-root data-task="${task.id}">
      <section class="panel mle-rep" data-mle-part="rep" aria-label="${I.S("Model", "Modelo")}">
        ${repHTML(I, task, r)}
      </section>
      <section
        class="panel mle-lang"
        data-mle-part="lang"
        aria-label="${I.S("Explain", "Explica")}"
      >
        ${langHTML(I, task, r)}
      </section>
      <section
        class="panel mle-support"
        data-mle-part="support"
        aria-label="${I.S("Support choice", "Elección de apoyo")}"
      >
        ${supportHTML(I, task)}
      </section>
    </div>
    ${h.backLink(I.S("All Represent & Explain tasks", "Todas las tareas"), h.mh("explain"))}`;
}

export async function render(ctx, I, sub, h) {
  await ensureStylesheet("mls-explain.css");
  if (!sub) return h.wrap("Represent & Explain", hubHTML(I, h));
  const task = taskById(sub);
  if (!task)
    return h.wrap(
      "Represent & Explain",
      html`${h.crumbs(I, ["Represent & Explain", h.mh("explain")])}
        <section class="panel">
          <h1 tabindex="-1">${I.T("That task is not here", "Esa tarea no está aquí")}</h1>
          <p><a href="${h.mh("explain")}">${I.T("See all tasks", "Ver todas las tareas")}</a></p>
        </section>`,
    );
  return h.wrap(I.S(task.title.en, task.title.es), taskHTML(I, task, h));
}

/* ------------------------------------------------------------------------------------------------ behaviour */
let cleanUp = null;
export function unmount() {
  cleanUp?.();
  cleanUp = null;
}
const reduced = () =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mount(root, ctx) {
  unmount();
  const box = root.querySelector("[data-mle-root]");
  if (!box) return;
  const task = taskById(box.dataset.task);
  if (!task) return;
  const I = i18nFor(ctx);
  const ctl = new AbortController();
  cleanUp = () => ctl.abort();
  const on = (type, fn) => box.addEventListener(type, fn, { signal: ctl.signal });
  wireHintLadders(box, I);
  const part = (name) => box.querySelector(`[data-mle-part="${name}"]`);
  const r = () => rec(task);
  const paint = (name, fn, focusKey) => {
    const el = part(name);
    const key = focusKey || document.activeElement?.closest?.("[data-mle-focus]")?.dataset.mleFocus;
    el.innerHTML = toHtml(fn());
    const target = key && el.querySelector(`[data-mle-focus="${CSS.escape(key)}"]`);
    if (target && !target.disabled) target.focus();
    else if (target && /[+-]$/.test(key))
      // The pressed button hit its end of the range and is now disabled: keep focus on its partner.
      el.querySelector(
        `[data-mle-focus="${CSS.escape(key.slice(0, -1) + (key.endsWith("+") ? "-" : "+"))}"]`,
      )?.focus();
  };
  const paintRep = (key, animate = false) => {
    paint("rep", () => repHTML(I, task, r()), key);
    const g = part("rep").querySelector(".mle-marker");
    const from = Number(g?.dataset.from);
    if (animate && g && from && !reduced()) {
      g.style.transform = `translateX(${from}px)`;
      g.getBoundingClientRect();
      g.classList.add("is-moving");
      requestAnimationFrame(() => {
        g.style.transform = "";
      });
    }
  };
  const stateChanged = (next, key, animate = false) => {
    const rr = r();
    rr.state = next;
    rr.result = null;
    save();
    paintRep(key, animate);
    announce(I.S(...Object.values(M.kindOf(task).describe(task.instances[rr.inst], next))), {
      toast: false,
    });
  };

  on("click", (e) => {
    const t = e.target;
    const rr = r();
    const x = task.instances[rr.inst];
    const step = t.closest("[data-mle-step]");
    if (step)
      return stateChanged(
        M.stepControl(task, x, rr.state, step.dataset.mleStep, Number(step.dataset.d)),
      );
    const op = t.closest("[data-mle-op]");
    if (op) {
      const [i, id] = op.dataset.mleOp.split(":");
      const ops = [...rr.state.ops];
      ops[Number(i)] = id;
      if (i === "0") ops[1] = null;
      return stateChanged(M.cleanState(task, x, { ops }), op.dataset.mleFocus, true);
    }
    const pick = t.closest("[data-mle-pick]");
    if (pick) {
      const picked = Number(pick.dataset.mlePick);
      return stateChanged(
        { picked, fix: picked === rr.state.picked ? rr.state.fix : null },
        pick.dataset.mleFocus,
      );
    }
    const fix = t.closest("[data-mle-fix]");
    if (fix) return stateChanged({ ...rr.state, fix: fix.dataset.mleFix }, fix.dataset.mleFocus);
    if (t.closest("[data-mle-check]")) {
      const ev = M.kindOf(task).evaluate(x, rr.state);
      const wasSolved = rr.solved;
      rr.result = ev.solved ? "right" : "notyet";
      if (!ev.solved && ev.why.code !== rr.miss) rr.hints = 0;
      rr.miss = ev.solved ? null : ev.why.code;
      if (ev.solved) rr.solved = true;
      save();
      paintRep("check");
      announceFeedback(
        I,
        rr.result,
        ev.solved
          ? I.S("Your model matches the problem.", "Tu modelo coincide con el problema.")
          : I.S(ev.why.msg.en, ev.why.msg.es),
      );
      if (ev.solved && !wasSolved) paint("lang", () => langHTML(I, task, r()), "none");
      return;
    }
    if (t.closest("[data-mle-new]")) {
      const inst = M.nextInstance(task, rr.inst);
      Object.assign(rr, {
        inst,
        state: M.kindOf(task).init(task.instances[inst]),
        result: null,
        miss: null,
        hints: 0,
        solved: false,
        lang: false,
        draft: "",
        counted: "",
      });
      save();
      paintRep("problem");
      paint("lang", () => langHTML(I, task, r()), "none");
      announce(
        I.S(
          `Problem ${inst + 1}. ${task.story(task.instances[inst]).en}`,
          `Problema ${inst + 1}. ${task.story(task.instances[inst]).es}`,
        ),
        { toast: false },
      );
      return;
    }
    const lv = t.closest("[data-mle-level]");
    if (lv) {
      load().level = M.cleanLevel(lv.dataset.mleLevel);
      save();
      paint("support", () => supportHTML(I, task), `lv${load().level}`);
      const sc = box.querySelector("[data-mle-scaffolds]");
      if (sc) sc.innerHTML = toHtml(scaffoldsHTML(I, task));
      announce(
        I.S(`Support: ${LEVEL_TEXT[load().level][0]}`, `Apoyo: ${LEVEL_TEXT[load().level][1]}`),
        { toast: false },
      );
      return;
    }
    const ins = t.closest("[data-mle-insert]");
    if (ins) {
      const ta = box.querySelector("[data-mle-text]");
      if (!ta) return;
      const add = ins.dataset.mleInsert;
      const at = ta.selectionStart ?? ta.value.length;
      const before = ta.value.slice(0, at);
      const sep = before && !/\s$/.test(before) ? " " : "";
      ta.value = `${before}${sep}${add}${ta.value.slice(ta.selectionEnd ?? at)}`;
      rr.draft = ta.value.slice(0, 2000);
      save();
      ta.focus();
      const pos = before.length + sep.length + add.length;
      ta.setSelectionRange(pos, pos);
      return;
    }
    if (t.closest("[data-mle-langcheck]")) {
      const res = M.languageCheck(rr.draft, M.kindOf(task).facts(x, rr.state));
      rr.lang = true;
      const st = load();
      if (res.good && rr.counted !== rr.draft.trim()) {
        st.progress = M.recordExplanation(st.progress, st.level, true);
        rr.counted = rr.draft.trim();
      }
      save();
      box.querySelector("[data-mle-checklist]").innerHTML = toHtml(checklistHTML(I, res));
      paint("support", () => supportHTML(I, task), "langcheck");
      const met = res.items.filter((i) => i.met).length;
      announce(
        res.empty
          ? I.S("Write your explanation first.", "Primero escribe tu explicación.")
          : I.S(
              `Your writing shows ${met} of ${res.items.length} things on the list.`,
              `Tu texto muestra ${met} de ${res.items.length} cosas de la lista.`,
            ),
        { toast: false },
      );
    }
  });
  on("input", (e) => {
    const ta = e.target.closest("[data-mle-text]");
    if (!ta) return;
    r().draft = ta.value.slice(0, 2000);
    save();
  });
  on("change", (e) => {
    const cb = e.target.closest("[data-mle-es]");
    if (!cb) return;
    load().es = cb.checked;
    save();
    const sc = box.querySelector("[data-mle-scaffolds]");
    if (sc) sc.innerHTML = toHtml(scaffoldsHTML(I, task));
  });
  on("ak:hint-used", (e) => {
    r().hints = e.detail.used;
    save();
  });
}
