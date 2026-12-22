// The grammar workshop and mixed review share the lesson activity player.
// The stage redraws itself, so an answer never reloads the page around it. Progress lives in src/grammar/store.js.
import { levelPickerHTML, readLevel, saveLevel } from "../../../shared/activity-tools/level.js";
import { activityProgressHTML, announceFeedback, feedbackPanelHTML, wireHintLadders } from "../activity-kit.js";
import { crumbsHTML } from "../components.js";
import { award } from "../engagement.js";
import { announce, BASE, html, icon, raw, rawText, toHtml } from "../util.js";
import { act, freshState, openItem, roundHTML } from "./activities.js";
import { en, hearHTML, starsHTML } from "./bits.js";
import { wireDrag } from "./drag.js";
import { flipRows, isEarlyGrade, parseRich, reviewSet, ROLES, roundsOf, writingChecks } from "./model.js";
import { printLesson } from "./print.js";
import { freshStudioUI, studioAction, studioHTML } from "./studio.js";
import { workshopAction, workshopHTML } from "./workshop.js";
import { finishLesson, lessonKey, loadProgram, missesIn, noteFirst, patchRecord, recordOf, rememberLesson } from "./store.js";

let I = null;
let ctx = null;
let stage = null;
let run = null;

export const gradeHref = (g) => `${BASE}/grammar/grade-${g.id}?grades=${g.picker}`;
export const lessonHref = (g, l) => `${BASE}/grammar/grade-${g.id}/${l.id}?grades=${g.picker}`;
export const reviewHref = (g) => `${BASE}/grammar/grade-${g.id}/review?grades=${g.picker}`;

const STEPS = [
  ["learn", ["Learn", "Aprende"], "bulb"],
  ["explore", ["Explore", "Explora"], "search"],
  ["read", ["Read", "Lee"], "book"],
  ["practice", ["Practice", "Practica"], "grid"],
  ["game", ["Game", "Juego"], "play"],
  ["studio", ["Revision studio", "Estudio de revisión"], "writing"],
  ["write", ["Write", "Escribe"], "writing"],
];
const WORKSHOP = ["explore", "read", "game", "studio"];
const PRACTICE = {
  scene: ["Match the picture", "Relaciona la imagen"],
  tap: ["Find the words", "Encuentra las palabras"],
  sort: ["Sort", "Clasifica"],
  make: ["Change a sentence", "Cambia una oración"],
  build: ["Build a sentence", "Arma una oración"],
  pick: ["Choose", "Elige"],
  mark: ["Punctuate", "Pon los signos"],
  fix: ["Edit", "Corrige"],
};
const screensOf = (lesson) => [
  { step: "learn", type: "learn", id: "learn" },
  ...roundsOf(lesson),
  { step: "write", type: "write", id: "write" },
];
const level = () => readLevel() || "l3_4";
const opts = () => ({ level: level(), early: isEarlyGrade(run.grade) });
const here = () => run.screens[run.at];
const activeTab = () => run.tab || (run.done ? "write" : PRACTICE[here().type] ? "practice" : here().step);
const openNow = () => openItem(here(), stateOf);
const stateOf = (id) => (run.states[id] ||= freshState(`${run.seed}:${id}`));

function start(grade, lesson, kind) {
  const key = kind === "review" ? `${grade.key}:review` : lessonKey(grade, lesson);
  if (run?.key === key) return;
  const rec = recordOf(loadProgram(), key);
  if (kind === "lesson") rememberLesson(key);
  const seed = `${key}:${Date.now()}`;
  run = { key, kind, grade, lesson, seed, states: {}, at: 0, flip: 0, done: false, write: { text: rec.text, checks: rec.checks, fb: null } };
  if (kind === "review") return newReview();
  run.screens = screensOf(lesson);
  run.at = Math.min(rec.at, run.screens.length - 1);
  run.tab = WORKSHOP.includes(rec.tab) ? rec.tab : "";
  run.workshop = { read: {}, game: {} };
  run.studio = rec.studio;
  run.studioUI = freshStudioUI();
}
function newReview() {
  const state = loadProgram();
  run.seed = `${run.key}:${Date.now()}`;
  run.states = {};
  run.at = 0;
  run.done = false;
  run.firsts = {};
  run.screens = reviewSet(run.lessons || run.grade.lessons, run.seed, (l) => missesIn(recordOf(state, lessonKey(run.grade, l)))).map((a) => ({ ...a, example: null, items: [a] }));
}

// ── learn ──────────────────────────────────────────────────────────────────
export const richHTML = (text) =>
  html`${parseRich(text).map((p) => {
    if (!p.role) return p.t;
    const label = ROLES[p.role];
    const quiet = p.role === "x" || p.role === "q";
    return html`<span class="gp-role is-${p.role}"><b>${p.t}</b>${quiet ? "" : html`<small>${I ? I.T(label[0], label[1]) : label[0]}</small>`}</span>`;
  })}`;

function learnHTML(lesson) {
  const bridge = html`<p>${I.T(lesson.home[0], lesson.home[1])}</p>`;
  return html`<div class="gp-learn">
    <section class="gp-rule" aria-labelledby="gpStageH">
      <h2 id="gpStageH" tabindex="-1">${I.T("The big idea", "La idea principal")}</h2>
      <p>${I.T(lesson.rule[0], lesson.rule[1])} ${hearHTML(I, lesson.rule[0])}</p>
    </section>
    <section class="gp-show" aria-labelledby="gpShowH">
      <h3 id="gpShowH">${I.T("See it in a sentence", "Míralo en una oración")}</h3>
      <ul>
        ${lesson.show.map((s) => html`<li>${hearHTML(I, s)}<p lang="en">${richHTML(s)}</p></li>`)}
      </ul>
    </section>
    <section class="gp-oops" aria-labelledby="gpOopsH">
      <h3 id="gpOopsH">${I.T("Watch out", "Cuidado")}</h3>
      <ul>
        ${lesson.oops.map((o) => {
          const [no, yes] = o.split("|");
          return html`<li>
            <p class="is-no">${icon("close")} <span class="visually-hidden">${I.T("Not this:", "Así no:")}</span> ${en(no)}</p>
            <p class="is-yes">${icon("check")} <span class="visually-hidden">${I.T("Write this:", "Escribe esto:")}</span> ${en(yes)}</p>
          </li>`;
        })}
      </ul>
    </section>
    ${
      I.mode === "en"
        ? html`<details class="gp-bridge"><summary>${icon("language")} ${I.T("If you speak Spanish", "Si hablas español")}</summary>${bridge}</details>`
        : html`<section class="gp-bridge"><h3>${icon("language")} ${I.T("If you speak Spanish", "Si hablas español")}</h3>${bridge}</section>`
    }
    <p class="gp-go"><button type="button" class="btn btn-primary" data-gp-open="explore">${I.T("Explore the examples", "Explora los ejemplos")} ${icon("arrow-right")}</button></p>
  </div>`;
}

function exploreHTML(lesson) {
  const rows = flipRows(lesson);
  const at = run.flip % lesson.flip.l.length;
  const compare = at === 0 ? 1 : 0;
  const label = lesson.flip.l[compare];
  return html`<div class="gp-explore">
    <section class="gp-machine" aria-labelledby="gpStageH">
      <h2 id="gpStageH" tabindex="-1">${I.T("Change it", "Cámbialo")}</h2>
      <p class="gp-note">${I.T("Tap each button. Watch the words change.", "Toca cada botón. Mira cómo cambian las palabras.")}</p>
      <div class="gp-switch" role="group" aria-label="${I.S("Change the words", "Cambiar las palabras")}">
        ${lesson.flip.l.map((l, i) => html`<button type="button" class="${i === at ? "is-on" : ""}" data-gp-flip="${i}" aria-pressed="${i === at}">${I.T(l[0], l[1])}</button>`)}
      </div>
      <ul class="gp-flips">
        ${rows.map((r) => html`<li>${hearHTML(I, r[at])}<p>${starsHTML(r[at])}</p></li>`)}
      </ul>
    </section>
    <details class="gp-compare">
      <summary>${I.T("Compare two versions", "Compara dos versiones")}</summary>
      <p>${I.T("Read each pair aloud. What changed? What stayed the same?", "Lee cada par en voz alta. ¿Qué cambió? ¿Qué quedó igual?")}</p>
      <dl>${rows.map((r) => html`<div>
        <dt>${I.T(...lesson.flip.l[at])}</dt><dd>${starsHTML(r[at])}</dd>
        <dt>${I.T(...label)}</dt><dd>${starsHTML(r[compare])}</dd>
      </div>`)}</dl>
    </details>
    <p class="gp-go"><button type="button" class="btn btn-primary" data-gp-open="read">${I.T("Read closely", "Lee con atención")} ${icon("arrow-right")}</button></p>
  </div>`;
}

// ── write ──────────────────────────────────────────────────────────────────
function writeHTML(lesson) {
  const w = lesson.write;
  const o = opts();
  const open = o.level !== "l5_6" || run.write.frames;
  const fb = run.write.fb;
  return html`<div class="gp-write">
    <h2 id="gpStageH" tabindex="-1">${I.T("Your turn to write", "Te toca escribir")}</h2>
    <p class="gp-note">${I.T("Your draft saves on this device.", "Tu borrador se guarda en este dispositivo.")}</p>
    <p class="gp-dir"><span>${I.T(w.p[0], w.p[1])}</span> ${hearHTML(I, w.p[0], { cls: "is-soft" })}</p>
    ${
      open
        ? html`<div class="gp-frames">
            <h3>${I.T("Use a sentence starter", "Usa un inicio de oración")}</h3>
            <div>${w.f.map((f, i) => html`<button type="button" class="gp-frame" data-gp-frame="${i}" lang="en">${f.replace(/___/g, "____")}</button>`)}</div>
            <h3>${I.T("Word bank", "Banco de palabras")}</h3>
            <div>${w.w.split(";").map((x, i) => html`<button type="button" class="gp-word" data-gp-word="${i}" lang="en">${x}</button>`)}</div>
          </div>`
        : html`<p><button type="button" class="btn small" data-gp-frames>${icon("bulb")} ${I.T("Show sentence starters", "Mostrar inicios de oración")}</button></p>`
    }
    <label class="gp-text" for="gpText">${I.T("Write in English", "Escribe en inglés")}</label>
    <textarea id="gpText" lang="en" rows="${o.early ? 3 : 4}" maxlength="1500" data-gp-text>${run.write.text}</textarea>
    <p class="gp-go">
      <button type="button" class="btn btn-primary" data-gp-write-check>${I.T("Check my writing", "Revisar mi escritura")}</button>
      ${o.early ? html`<button type="button" class="btn" data-gp-said>${icon("speaking")} ${I.T("I said it out loud", "La dije en voz alta")}</button>` : ""}
    </p>
    ${
      fb
        ? feedbackPanelHTML(I, {
            status: fb.ok ? "right" : "notyet",
            title: fb.spoken
              ? I.T("Compare with the example", "Compara con el ejemplo")
              : fb.ok
                ? I.T("The basic writing checks passed", "Tu texto pasó la revisión básica")
                : I.T("Look at it one more time", "Míralo una vez más"),
            why: fb.ok
              ? I.T("Now read the example. Then check your own work.", "Ahora lee el ejemplo. Luego revisa tu trabajo.")
              : html`<span class="gp-tolist">${fb.todo.map((t) => html`<span>${I.T(t[0], t[1])}</span>`)}</span>`,
          })
        : ""
    }
    ${
      fb
        ? html`<div class="gp-model">
            <h3>${I.T("An example", "Un ejemplo")}</h3>
            <p lang="en">${w.m} ${hearHTML(I, w.m)}</p>
            <fieldset>
              <legend>${I.T("Check your own work", "Revisa tu trabajo")}</legend>
              ${w.c.map((c, i) => html`<label><input type="checkbox" data-gp-self="${i}" ${run.write.checks.includes(i) ? raw("checked") : ""} /> <span>${I.T(c[0], c[1])}</span></label>`)}
            </fieldset>
            <p class="gp-go"><button type="button" class="btn btn-primary" data-gp-finish>${I.T("Finish the lesson", "Terminar la lección")} ${icon("check")}</button></p>
          </div>`
        : ""
    }
  </div>`;
}

// ── done ───────────────────────────────────────────────────────────────────
function doneHTML() {
  const review = run.kind === "review";
  const first = Object.values(review ? run.firsts : recordOf(loadProgram(), run.key).first);
  const good = first.filter(Boolean).length;
  const list = run.grade.lessons;
  const next = review ? null : list[list.findIndex((l) => l.id === run.lesson.id) + 1];
  return html`<div class="gp-done">
    <p class="gp-done-art" aria-hidden="true">${review ? "🎉" : run.lesson.e}</p>
    <h2 id="gpStageH" tabindex="-1">${review ? I.T("Review finished", "Repaso terminado") : I.T("Lesson finished", "Lección terminada")}</h2>
    ${first.length ? html`<p>${I.T(`You got ${good} of ${first.length} right on the first try.`, `Tuviste ${good} de ${first.length} correctas al primer intento.`)} ${I.T("This is practice, not a grade.", "Esto es práctica, no una calificación.")}</p>` : ""}
    ${review ? "" : html`<p class="gp-can">${icon("check")} ${I.T(`You practiced: ${run.lesson.can[0]}`, `Practicaste: ${run.lesson.can[1]}`)}</p>`}
    <p class="gp-done-go">
      ${
        review
          ? html`<button type="button" class="btn btn-primary" data-gp-again>${I.T("New review", "Nuevo repaso")} ${icon("retry")}</button>`
          : next
            ? html`<a class="btn btn-primary" href="${lessonHref(run.grade, next)}">${I.T("Next lesson", "Siguiente lección")}: ${I.T(next.t[0], next.t[1])} ${icon("arrow-right")}</a>`
            : html`<a class="btn btn-primary" href="${reviewHref(run.grade)}">${I.T("Mixed review", "Repaso mixto")} ${icon("arrow-right")}</a>`
      }
      ${review ? "" : html`<button type="button" class="btn" data-gp-again>${icon("retry")} ${I.T("Practice again", "Practicar otra vez")}</button>`}
      <a class="btn" href="${gradeHref(run.grade)}">${I.T("All lessons", "Todas las lecciones")}</a>
    </p>
  </div>`;
}

// ── stage ──────────────────────────────────────────────────────────────────
function stepsHTML() {
  if (run.kind === "review") return "";
  const now = activeTab();
  return html`<div class="gp-steps" role="tablist" aria-label="${I.S("Lesson sections", "Secciones de la lección")}">
    ${STEPS.map(([id, name, ic]) => html`<button type="button" role="tab" id="gp-tab-${id}" class="${id === now ? "is-now" : ""}"
      data-gp-step="${id}" aria-controls="gpPanel" aria-selected="${id === now}" tabindex="${id === now ? 0 : -1}">
      ${icon(ic)}<span>${I.T(name[0], name[1])}</span></button>`)}
  </div>`;
}

function practiceNavHTML(acts) {
  return html`<nav class="gp-rounds" aria-label="${I.S("Practice activities", "Actividades de práctica")}">
    ${acts.map((r) => html`<button type="button" data-gp-round="${r.id}" ${r === here() ? html`aria-current="step"` : ""}>
      ${I.T(...PRACTICE[r.type])}</button>`)}
  </nav>`;
}
function bodyHTML() {
  if (run.done) return doneHTML();
  if (run.tab === "explore") return exploreHTML(run.lesson);
  if (run.tab === "studio") return studioHTML(I, run.lesson, run.studio, run.studioUI);
  if (run.tab) return html`${workshopHTML(I, run.lesson, run.tab, run.workshop[run.tab])}
    ${run.tab === "read" ? html`<p class="gp-go"><button type="button" class="btn btn-primary" data-gp-open="practice">${I.T("Start practice", "Empieza a practicar")} ${icon("arrow-right")}</button></p>` : ""}`;
  const s = here();
  if (s.type === "learn") return learnHTML(run.lesson);
  if (s.type === "write") return writeHTML(run.lesson);
  return roundHTML(I, s, stateOf, opts());
}
function stageHTML() {
  const acts = run.screens.filter((s) => s.type !== "learn" && s.type !== "write");
  const n = acts.indexOf(here()) + 1;
  const review = run.kind === "review";
  const tab = review ? "" : activeTab();
  return html`${stepsHTML()}
    <div class="gp-panel" id="gpPanel" ${review ? "" : html`role="tabpanel" aria-labelledby="gp-tab-${tab}" tabindex="0"`}>
      ${tab === "practice" ? practiceNavHTML(acts) : ""}
      ${!run.done && !run.tab && n ? html`<div class="gp-progress">${activityProgressHTML(I, n, acts.length, { label: I.S(`Activity ${n} of ${acts.length}`, `Actividad ${n} de ${acts.length}`) })}
        ${run.at > 0 ? html`<button type="button" class="btn small ghost" data-gp-back>${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>` : ""}</div>` : ""}
      <div class="gp-body">${bodyHTML()}</div>
    </div>`;
}

function draw(focus = "") {
  if (!stage) return;
  stage.innerHTML = toHtml(stageHTML());
  stage.classList.toggle("is-early", isEarlyGrade(run.grade));
  const el = focus && stage.querySelector(focus);
  if (el) el.focus({ preventScroll: focus !== "#gpStageH" });
}
function go(at, focusTab = false) {
  run.tab = "";
  run.at = Math.max(0, Math.min(run.screens.length - 1, at));
  run.done = false;
  if (run.kind === "lesson") patchRecord(run.key, { at: run.at, tab: "" });
  draw(focusTab ? `#gp-tab-${activeTab()}` : "#gpStageH");
  if (!focusTab) stage.scrollIntoView({ block: "start", behavior: "auto" });
}
function openTab(id, focusTab = false) {
  if (WORKSHOP.includes(id)) {
    run.tab = id;
    run.done = false;
    patchRecord(run.key, { tab: id });
    draw(focusTab ? `#gp-tab-${id}` : "#gpStageH");
    if (!focusTab) stage.scrollIntoView({ block: "start", behavior: "auto" });
    return;
  }
  const matches = (s) => id === "practice" ? Boolean(PRACTICE[s.type]) : s.step === id;
  if (!run.tab && !run.done && matches(here())) return;
  // Keep the same round when coming back from a supplemental panel.
  const resume = matches(here()) ? run.at : run.screens.findIndex((s) => matches(s) && s.items?.some((a) => !run.states[a.id]?.over));
  go(resume >= 0 ? resume : run.screens.findIndex(matches), focusTab);
}
function finish() {
  run.done = true;
  if (run.kind === "lesson") {
    finishLesson(run.key);
    award(ctx, `grammar:${run.key}`, 10, "Grammar lesson");
  }
  draw("#gpStageH");
  stage.scrollIntoView({ block: "start", behavior: "auto" });
}

export function lessonPageHTML(i18n, grade, lesson, kind) {
  I = i18n;
  start(grade, lesson, kind);
  run.grade = grade;
  const review = kind === "review";
  const title = review ? ["Mixed review", "Repaso mixto"] : lesson.t;
  return html`${crumbsHTML([
      [I.S("Writing", "Escritura"), `${BASE}/Writing?grades=${grade.picker}`],
      [I.S("Grammar", "Gramática"), gradeHref(grade)],
      [I.S(title[0], title[1]), null],
    ])}
    <article class="gp gp-lesson d-writing">
      <header class="gp-lesson-head">
        <span class="gp-tile" aria-hidden="true">${review ? "🔀" : lesson.e}</span>
        <div>
          <p class="gp-eyebrow">${I.T(grade.name[0], grade.name[1])}</p>
          <h1 tabindex="-1">${I.T(title[0], title[1])}</h1>
          <p class="gp-can">${review ? I.T("Answer ten questions from all the lessons in this grade. Each review is different.", "Responde diez preguntas de todas las lecciones de este grado. Cada repaso es diferente.") : I.T(lesson.can[0], lesson.can[1])}</p>
        </div>
        <div class="gp-level" data-gp-level>${raw(levelMarkup())}</div>
      </header>
      <div class="gp-stage" id="gpStage">${raw(rawText(stageHTML()))}</div>
      ${review ? "" : workbookHTML(grade, lesson)}
    </article>`;
}
function workbookHTML(grade, lesson) {
  const path = `${BASE}/grammar-workbooks/grade-${grade.id}/${lesson.id}`;
  return html`<aside class="gp-workbook no-print" data-page-downloads aria-labelledby="gpWorkbookH">
    <div><h2 id="gpWorkbookH">${I.T("Student workbook", "Cuaderno de práctica")}</h2>
      <p>${I.T("Review the rule, practice your skill, and write on your own.", "Repasa la regla, practica y escribe por tu cuenta.")}</p></div>
    <div class="gp-downloads">
      <a class="btn" href="${path}.pdf" download>${I.T("Download PDF", "Descargar PDF")}</a>
      <a class="btn" href="${path}.docx" download>${I.T("Editable Word", "Word editable")}</a>
      <button type="button" class="btn" data-gp-print>${icon("print")} ${I.T("Print practice", "Imprimir práctica")}</button>
    </div>
  </aside>`;
}
const levelMarkup = () => levelPickerHTML(level(), (a, b) => toHtml(I.T(a, b)));

export function mountLesson(root, c) {
  ctx = c;
  stage = root.querySelector("#gpStage");
  if (!stage) return;
  stage.classList.toggle("is-early", isEarlyGrade(run.grade));
  wireHintLadders(stage.parentElement, I);
  wireDrag(stage);
  stage.addEventListener("keydown", (event) => {
    const button = event.target.closest("[data-gp-step]");
    if (!button) return;
    const index = STEPS.findIndex(([id]) => id === button.dataset.gpStep);
    const last = STEPS.length - 1;
    const to = { Home: 0, End: last, ArrowLeft: (index + last) % STEPS.length, ArrowRight: (index + 1) % STEPS.length }[event.key];
    if (!Number.isInteger(to)) return;
    event.preventDefault();
    stage.querySelector(`#gp-tab-${STEPS[to][0]}`).focus();
  });
  stage.addEventListener("focusout", (event) => {
    const list = event.target.closest('[role="tablist"]');
    if (list && !list.contains(event.relatedTarget)) {
      for (const button of list.querySelectorAll('[role="tab"]')) {
        button.tabIndex = button.getAttribute("aria-selected") === "true" ? 0 : -1;
      }
    }
  });
  stage.addEventListener("focusin", (event) => {
    const tab = event.target.closest("[data-gp-step]");
    if (!tab) return;
    for (const button of tab.parentElement.querySelectorAll("[data-gp-step]")) button.tabIndex = button === tab ? 0 : -1;
  });
  stage.addEventListener("ak:hint-used", (e) => {
    stateOf(openNow().id).hints = e.detail.used;
  });
}
export function unmountLesson() {
  stage = null;
  run = null;
}

const FOCUS = [
  ["gaIn", (d) => `[data-ga-in="${d.gaIn}"]`],
  ["gaGap", (d) => `[data-ga-gap="${d.gaGap}"]`],
  ["gaTool", (d) => `[data-ga-tool="${d.gaTool}"]`],
  ["gaSel", (d) => `[data-ga-sel="${d.gaSel}"]`],
];
function answer(target) {
  const s = openNow();
  const st = stateOf(s.id);
  const b = target.closest("button, form");
  const res = act(target, s, st, opts());
  if (!res) return false;
  if (res.say) announce(I.S(res.say[0], res.say[1]), { toast: res.verdict !== "right" });
  if (res.verdict === "right" || res.verdict === "notyet" || res.verdict === "shown") {
    const id = res.part ? `${s.id}:${res.part}` : s.id;
    if (run.kind === "review") {
      if (!(id in run.firsts) && res.part !== "find") run.firsts[id] = res.verdict === "right" ? 1 : 0;
    } else if (res.part !== "find") noteFirst(run.key, id, res.verdict === "right");
    if (st.fb) announceFeedback(I, st.fb.status, speakable(st.fb.why(I)));
    else if (!res.say) announce(I.S("Right.", "Correcto."), { toast: false });
  }
  // The round goes on to its next item; only its last answer brings up the Next button.
  if (res.over && openNow() !== s) {
    draw();
    stage.querySelector(".gp-open")?.scrollIntoView({ block: "nearest", behavior: "auto" });
    focusFirstOpen();
    return true;
  }
  const keep = FOCUS.find(([k]) => k in b.dataset);
  let focus = keep ? keep[1](b.dataset) : "";
  if (focus && !res.over) {
    draw(focus);
    if (document.activeElement === document.body || document.activeElement?.disabled) focusFirstOpen();
    return true;
  }
  draw(res.over ? "[data-gp-next]" : "");
  if (!res.over) focusFirstOpen();
  return true;
}
/** After an answer the pressed button may be gone or disabled: put focus on the next thing to press. */
function focusFirstOpen() {
  const el = stage.querySelector(
    ".gp-scene:not([disabled]), .gp-chip, .gp-bin-btn:not([disabled]), .gp-bank .gp-word:not([disabled]), .gp-option:not([disabled]), .gp-tapline .gp-word:not([disabled]), .gp-gap, [data-ga-check]:not([disabled])",
  );
  el?.focus({ preventScroll: true });
}
function speakable(markup) {
  if (typeof markup === "string") return markup;
  const box = document.createElement("div");
  box.innerHTML = toHtml(markup);
  return box.textContent.replace(/\s+/g, " ").trim();
}

function insertText(text) {
  const box = stage.querySelector("[data-gp-text]");
  const { selectionStart: a, selectionEnd: b, value } = box;
  const gap = value.slice(0, a).lastIndexOf("____");
  // A word from the bank fills the next blank first; otherwise it goes in at the cursor.
  const blank = value.indexOf("____");
  if (blank >= 0 && !text.includes("____")) {
    box.value = value.slice(0, blank) + text + value.slice(blank + 4);
    box.selectionStart = box.selectionEnd = blank + text.length;
  } else {
    const lead = a && gap < 0 && !/\s$/.test(value.slice(0, a)) ? " " : "";
    box.value = value.slice(0, a) + lead + text + value.slice(b);
    box.selectionStart = box.selectionEnd = a + lead.length + text.length;
  }
  run.write.text = box.value;
  patchRecord(run.key, { text: box.value });
  box.focus();
}
function checkWriting() {
  const text = stage.querySelector("[data-gp-text]").value;
  run.write.text = text;
  const c = writingChecks(text);
  if (!c.words) {
    announce(I.S("Write your sentence first.", "Primero escribe tu oración."));
    stage.querySelector("[data-gp-text]").focus();
    return;
  }
  const todo = [];
  if (text.includes("___")) todo.push(["Fill in every blank.", "Completa todos los espacios."]);
  if (c.words < 3) todo.push(["Write a whole sentence.", "Escribe una oración completa."]);
  if (!c.capital) todo.push(["Start with a capital letter.", "Empieza con mayúscula."]);
  if (c.loneI) todo.push(["Write the word I with a capital letter.", "Escribe la palabra I con mayúscula."]);
  // A letter ends with a name, so it has no closing mark to look for.
  if (!c.end && !run.lesson.write.letter) todo.push(["End with a period, a question mark or an exclamation mark.", "Termina con punto, signo de pregunta o de exclamación."]);
  run.write.fb = { ok: !todo.length, todo };
  draw(".gp-write .ak-feedback");
  announce(todo.length ? todo.map((t) => I.S(t[0], t[1])).join(" ") : I.S("The basic writing checks passed.", "Tu texto pasó la revisión básica."), { toast: false });
  stage.querySelector("[data-gp-write-check]")?.focus({ preventScroll: true });
}

export function onLessonClick(e) {
  if (!run || !stage) return false;
  const lv = e.target.closest("[data-gp-level] [data-my-level]");
  if (lv) {
    saveLevel(lv.dataset.myLevel);
    const host = lv.closest("[data-gp-level]");
    host.innerHTML = levelMarkup();
    host.querySelector(`[data-my-level="${lv.dataset.myLevel}"]`)?.focus();
    draw();
    return true;
  }
  const b = e.target.closest("button");
  if (b && "gpPrint" in b.dataset) return (printLesson(I, run.grade, run.lesson), true);
  if (!b || !stage.contains(b) || b.dataset.say || "akHintNext" in b.dataset) return false;
  if (b.type === "submit") e.preventDefault();
  const d = b.dataset;
  if ("gpFlip" in d) {
    run.flip = Number(d.gpFlip);
    draw(`[data-gp-flip="${run.flip}"]`);
    announce([...stage.querySelectorAll(".gp-flips p")].map((p) => p.textContent).join(". "), { toast: false });
  } else if ("gpStep" in d) {
    openTab(d.gpStep, true);
  } else if ("gpOpen" in d) {
    openTab(d.gpOpen);
  } else if ("gpRound" in d) {
    go(run.screens.findIndex((s) => s.id === d.gpRound));
  } else if ("gpStudio" in d && run.tab === "studio") {
    const result = studioAction(run.lesson, run.studio, run.studioUI, d.gpStudio);
    if (!result) return false;
    run.studio = result.state;
    run.studioUI = result.ui;
    patchRecord(run.key, { studio: run.studio });
    const action = d.gpStudio;
    const focus = action === "hint" ? '[data-gp-studio="hint"]' : run.studio.solved ? "#gpStudioResult" : run.studioUI.wrong !== null ? `[data-gp-studio="${action}"]` : "#gpStageH";
    draw(focus);
    if (run.studioUI.wrong !== null) announce(I.S("Try another version.", "Prueba otra versión."), { toast: false });
    if (action !== "hint") stage.scrollIntoView({ block: "start", behavior: "auto" });
  } else if ("gpWorkshop" in d && run.workshop?.[run.tab]) {
    const response = workshopAction(I, run.lesson, run.tab, run.workshop[run.tab], b);
    if (!response) return false;
    draw(response.focus || "#gpStageH");
    if (response.focus === "#gpCopyHeading" || response.focus === "#gpStageH") {
      stage.scrollIntoView({ block: "start", behavior: "auto" });
    }
    if (response.message) announce(response.message, { toast: false });
  } else if ("gpNext" in d) run.at + 1 < run.screens.length ? go(run.at + 1) : finish();
  else if ("gpBack" in d) go(run.at - 1);
  else if ("gpFrame" in d) insertText(`${run.write.text.trim() ? " " : ""}${run.lesson.write.f[Number(d.gpFrame)].replace(/___/g, "____")}`);
  else if ("gpWord" in d) insertText(run.lesson.write.w.split(";")[Number(d.gpWord)]);
  else if ("gpFrames" in d) {
    run.write.frames = true;
    draw("[data-gp-frame]");
  } else if ("gpWriteCheck" in d) checkWriting();
  else if ("gpSaid" in d) {
    run.write.fb = { ok: true, spoken: true, todo: [] };
    draw("[data-gp-finish]");
  } else if ("gpFinish" in d) finish();
  else if ("gpAgain" in d) {
    if (run.kind === "review") newReview();
    else {
      run.states = {};
      run.seed = `${run.key}:${Date.now()}`;
      run.write.fb = null;
    }
    go(run.kind === "review" ? 0 : 1);
  } else return run.tab ? false : answer(b);
  return true;
}
export function onLessonInput(e) {
  if (!run || !e.target.matches?.("[data-gp-text]")) return;
  run.write.text = e.target.value;
  patchRecord(run.key, { text: e.target.value });
}
export function onLessonChange(e) {
  if (!run || !e.target.matches?.("[data-gp-self]")) return;
  const n = Number(e.target.dataset.gpSelf);
  run.write.checks = e.target.checked ? [...new Set([...run.write.checks, n])] : run.write.checks.filter((x) => x !== n);
  patchRecord(run.key, { checks: run.write.checks });
}
