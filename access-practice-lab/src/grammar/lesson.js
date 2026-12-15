// The grammar lesson player and the mixed review: Learn → Try it → Practice → Write, one screen at a time.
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
import { finishLesson, lessonKey, loadProgram, missesIn, noteFirst, patchRecord, recordOf } from "./store.js";

let I = null;
let ctx = null;
let stage = null;
let run = null;

export const gradeHref = (g) => `${BASE}/grammar/grade-${g.id}?grades=${g.picker}`;
export const lessonHref = (g, l) => `${BASE}/grammar/grade-${g.id}/${l.id}?grades=${g.picker}`;
export const reviewHref = (g) => `${BASE}/grammar/grade-${g.id}/review?grades=${g.picker}`;

const STEPS = [
  ["learn", ["Learn", "Aprende"], "bulb"],
  ["try", ["Try it", "Inténtalo"], "play"],
  ["practice", ["Practice", "Practica"], "grid"],
  ["write", ["Write", "Escribe"], "writing"],
];
const screensOf = (lesson) => [
  { step: "learn", type: "learn", id: "learn" },
  ...roundsOf(lesson),
  { step: "write", type: "write", id: "write" },
];
const level = () => readLevel() || "l3_4";
const opts = () => ({ level: level(), early: isEarlyGrade(run.grade) });
const here = () => run.screens[run.at];
const openNow = () => openItem(here(), stateOf);
const stateOf = (id) => (run.states[id] ||= freshState(`${run.seed}:${id}`));

function start(grade, lesson, kind) {
  const key = kind === "review" ? `${grade.key}:review` : lessonKey(grade, lesson);
  if (run?.key === key) return;
  const rec = recordOf(loadProgram(), key);
  const seed = `${key}:${Date.now()}`;
  run = { key, kind, grade, lesson, seed, states: {}, at: 0, flip: 0, done: false, write: { text: rec.text, checks: rec.checks, fb: null } };
  if (kind === "review") return newReview();
  run.screens = screensOf(lesson);
  run.at = Math.min(rec.at, run.screens.length - 1);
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
  const rows = flipRows(lesson);
  const n = lesson.flip.l.length;
  const at = run.flip % n;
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
    <section class="gp-machine" aria-labelledby="gpFlipH">
      <h3 id="gpFlipH">${I.T("Switch it", "Cámbialo")}</h3>
      <p class="gp-note">${I.T("Tap each button. Watch the words change.", "Toca cada botón. Mira cómo cambian las palabras.")}</p>
      <div class="gp-switch" role="group" aria-label="${I.S("Switch the words", "Cambiar las palabras")}">
        ${lesson.flip.l.map((l, i) => html`<button type="button" class="${i === at ? "is-on" : ""}" data-gp-flip="${i}" aria-pressed="${i === at}">${I.T(l[0], l[1])}</button>`)}
      </div>
      <ul class="gp-flips">
        ${rows.map((r) => html`<li>${hearHTML(I, r[at])}<p>${starsHTML(r[at])}</p></li>`)}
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
    <p class="gp-go"><button type="button" class="btn btn-primary" data-gp-next>${I.T("Try it", "Inténtalo")} ${icon("arrow-right")}</button></p>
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
    <p class="gp-dir"><span>${I.T(w.p[0], w.p[1])}</span> ${hearHTML(I, w.p[0], { cls: "is-soft" })}</p>
    ${
      open
        ? html`<div class="gp-frames">
            <h3>${I.T("Start with a sentence frame", "Empieza con un marco de oración")}</h3>
            <div>${w.f.map((f, i) => html`<button type="button" class="gp-frame" data-gp-frame="${i}" lang="en">${f.replace(/___/g, "____")}</button>`)}</div>
            <h3>${I.T("Word bank", "Banco de palabras")}</h3>
            <div>${w.w.split(";").map((x, i) => html`<button type="button" class="gp-word" data-gp-word="${i}" lang="en">${x}</button>`)}</div>
          </div>`
        : html`<p><button type="button" class="btn small" data-gp-frames>${icon("bulb")} ${I.T("Show sentence frames", "Mostrar marcos de oración")}</button></p>`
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
            title: fb.ok ? I.T("Your sentence is ready to share", "Tu oración está lista para compartir") : I.T("One more look", "Una mirada más"),
            why: fb.ok
              ? I.T("Now compare it with the example and check your own work.", "Ahora compárala con el ejemplo y revisa tu trabajo.")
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
    ${first.length ? html`<p>${I.T(`${good} of ${first.length} answers were right on the first try.`, `${good} de ${first.length} respuestas fueron correctas al primer intento.`)} ${I.T("This is practice, not a grade.", "Esto es práctica, no una calificación.")}</p>` : ""}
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
  const now = run.done ? "" : here().step;
  const order = STEPS.map((s) => s[0]);
  return html`<ol class="gp-steps" aria-label="${I.S("Lesson steps", "Pasos de la lección")}">
    ${STEPS.map(([id, name, ic], i) => {
      const past = run.done || order.indexOf(now) > i;
      return html`<li><button type="button" class="${id === now ? "is-now" : past ? "is-past" : ""}" data-gp-step="${id}" ${id === now ? html`aria-current="step"` : ""}>${icon(past ? "check" : ic)}<span>${I.T(name[0], name[1])}</span></button></li>`;
    })}
  </ol>`;
}
function bodyHTML() {
  if (run.done) return doneHTML();
  const s = here();
  if (s.type === "learn") return learnHTML(run.lesson);
  if (s.type === "write") return writeHTML(run.lesson);
  return roundHTML(I, s, stateOf, opts());
}
function stageHTML() {
  const acts = run.screens.filter((s) => s.type !== "learn" && s.type !== "write");
  const n = acts.indexOf(here()) + 1;
  return html`${stepsHTML()}
    ${!run.done && n ? html`<div class="gp-progress">${activityProgressHTML(I, n, acts.length, { label: I.S(`Activity ${n} of ${acts.length}`, `Actividad ${n} de ${acts.length}`) })}
      ${run.at > 0 ? html`<button type="button" class="btn small ghost" data-gp-back>${icon("arrow-left")} ${I.T("Back", "Atrás")}</button>` : ""}</div>` : ""}
    <div class="gp-body">${bodyHTML()}</div>`;
}

function draw(focus = "") {
  if (!stage) return;
  stage.innerHTML = toHtml(stageHTML());
  stage.classList.toggle("is-early", isEarlyGrade(run.grade));
  const el = focus && stage.querySelector(focus);
  if (el) el.focus({ preventScroll: focus !== "#gpStageH" });
}
function go(at) {
  run.at = Math.max(0, Math.min(run.screens.length - 1, at));
  run.done = false;
  if (run.kind === "lesson") patchRecord(run.key, { at: run.at });
  draw("#gpStageH");
  stage.scrollIntoView({ block: "start", behavior: "auto" });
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
          <p class="gp-can">${review ? I.T("Ten questions from every lesson in this grade. Each review is different.", "Diez preguntas de todas las lecciones de este grado. Cada repaso es diferente.") : I.T(lesson.can[0], lesson.can[1])}</p>
        </div>
        <div class="gp-level" data-gp-level>${raw(levelMarkup())}</div>
      </header>
      <div class="gp-stage" id="gpStage">${raw(rawText(stageHTML()))}</div>
      ${review ? "" : html`<p class="gp-foot no-print"><button type="button" class="btn" data-gp-print>${icon("print")} ${I.T("Print a practice page", "Imprimir una hoja de práctica")}</button></p>`}
    </article>`;
}
const levelMarkup = () => levelPickerHTML(level(), (a, b) => toHtml(I.T(a, b)));

export function mountLesson(root, c) {
  ctx = c;
  stage = root.querySelector("#gpStage");
  if (!stage) return;
  stage.classList.toggle("is-early", isEarlyGrade(run.grade));
  wireHintLadders(stage.parentElement, I);
  wireDrag(stage);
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
  announce(todo.length ? todo.map((t) => I.S(t[0], t[1])).join(" ") : I.S("Your sentence is ready to share.", "Tu oración está lista para compartir."), { toast: false });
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
    const to = run.screens.findIndex((s) => s.step === d.gpStep && !(s.items || [s]).every((a) => run.states[a.id]?.over));
    go(to >= 0 ? to : run.screens.findIndex((s) => s.step === d.gpStep));
  } else if ("gpNext" in d) run.at + 1 < run.screens.length ? go(run.at + 1) : finish();
  else if ("gpBack" in d) go(run.at - 1);
  else if ("gpFrame" in d) insertText(`${run.write.text.trim() ? " " : ""}${run.lesson.write.f[Number(d.gpFrame)].replace(/___/g, "____")}`);
  else if ("gpWord" in d) insertText(run.lesson.write.w.split(";")[Number(d.gpWord)]);
  else if ("gpFrames" in d) {
    run.write.frames = true;
    draw("[data-gp-frame]");
  } else if ("gpWriteCheck" in d) checkWriting();
  else if ("gpSaid" in d) {
    run.write.fb = { ok: true, todo: [] };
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
  } else return answer(b);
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
