// /learn-cycle — The Language Page Learning Cycle (docs/language-page/learning-cycle/README.md).
//   /learn-cycle                       the four lessons
//   /learn-cycle/<id>                  student  (?path=short · ?support=substantial|light|independent · ?stage=)
//   /learn-cycle/<id>/teacher          co-teaching plan and evidence (password on eduwonderlab.com, as every teacher path)
//   /learn-cycle/<id>/family           family page
//   /learn-cycle/<id>/growth           the learner's work, side by side
//   /learn-cycle/demo                  walk-through with made-up learner data
// Everything is computed in the browser; nothing a person types is sent anywhere.
import { bucketOf, trackActivity } from "../../../shared/signals/client.js";
import { crumbsHTML } from "../components.js";
import { demoHTML } from "../cycle/ui/demo.js";
import { CYCLE, loadJSON } from "../cycle/ui/common.js";
import { familyAction, familyHTML } from "../cycle/ui/family.js";
import { growthAction, growthHTML } from "../cycle/ui/growth.js";
import { hubHTML } from "../cycle/ui/hub.js";
import { doneStages, studentAction, studentHTML } from "../cycle/ui/student.js";
import { readEvidenceFiles, teacherAction, teacherHTML } from "../cycle/ui/coteach.js";
import { LESSON_IDS, LEVELS, STAGES } from "../cycle/model.js";
import { lessonRecord, loadCycle, MAX_TEXT, saveCycle } from "../cycle/store.js";
import { i18nFor } from "../i18n.js";
import { ensureStylesheet, html } from "../util.js";

const fresh = (id = "") => ({
  id,
  text: {},
  modality: {},
  focus: "",
  scroll: false,
  tab: "plan",
  setting: "whole-group",
  learner: 0,
  imported: [],
  importError: "",
  demoStep: 0,
  deepLinked: false,
  folds: {},
});
let ui = fresh();
let screen = null;

async function load(ctx) {
  const { id, sub } = ctx.route;
  const I = i18nFor(ctx);
  if (!id)
    return {
      kind: "hub",
      I,
      lessons: await Promise.all(LESSON_IDS.map((x) => loadJSON(`${x}.json`))),
    };
  if (id === "demo") {
    const demo = await loadJSON("demo-journey.json");
    return { kind: "demo", I, demo, lesson: await loadJSON(`${demo.lesson}.json`) };
  }
  if (!LESSON_IDS.includes(id)) return { kind: "missing", I };
  const lesson = await loadJSON(`${id}.json`);
  const kind = ["teacher", "family", "growth"].includes(sub) ? sub : "student";
  // The teacher record is requested only on the teacher view, so a student device never downloads it.
  const plan = kind === "teacher" ? await loadJSON(`teacher/${id}.json`) : null;
  return { kind, I, lesson, plan };
}

/** Link settings: a short path and a pinned support level travel in the address a teacher shares. */
function linkSettings(ctx) {
  const q = ctx.route.q || {};
  return {
    path: q.path === "short" ? "short" : "full",
    pin: LEVELS.includes(q.support) ? q.support : "",
    stage: STAGES.includes(q.stage) ? q.stage : "",
  };
}

function withRecord(ctx) {
  const data = loadCycle();
  const record = screen.lesson ? lessonRecord(data, screen.lesson.id) : null;
  return { ...screen, ...linkSettings(ctx), ui, data, record, I: i18nFor(ctx) };
}

const VIEWS = {
  hub: hubHTML,
  demo: demoHTML,
  student: studentHTML,
  teacher: teacherHTML,
  family: familyHTML,
  growth: growthHTML,
};
const TITLES = {
  teacher: ["Teach", "Enseñar"],
  family: ["Family", "Familia"],
  growth: ["My growth", "Mi progreso"],
  demo: ["Demonstration", "Demostración"],
};

/** A redraw replaces the page: remember which disclosures were open so they stay as the person left them. */
function rememberFolds() {
  for (const el of globalThis.document?.querySelectorAll("#app details[data-cy-fold]") || []) ui.folds[el.dataset.cyFold] = el.open;
}

/** Anonymous activity counts (shared/signals/client.js): which stage a learner reached, never what they wrote. */
let visit = null;
function endVisit() {
  visit?.v.end();
  visit = null;
}
function trackCycle(args) {
  if (screen?.kind !== "student" || !screen.lesson) return endVisit();
  const id = screen.lesson.id;
  if (visit?.id !== id) {
    endVisit();
    visit = { id, v: trackActivity(`cycle:${id}`) };
  }
  const done = doneStages(screen.lesson, args.record);
  if (done.size) visit.v.step(bucketOf(done.size, STAGES.length));
  if (done.has("independent")) visit.v.complete();
}

export async function render(ctx) {
  const key = `${ctx.route.id || ""}/${ctx.route.sub || ""}`;
  if (ui.id !== key) ui = fresh(key);
  else rememberFolds();
  await ensureStylesheet("cycle.css");
  let I = i18nFor(ctx);
  try {
    screen = await load(ctx);
  } catch (error) {
    console.error("[learn-cycle]", error);
    // On eduwonderlab.com the teacher record is behind the teacher password.
    screen = { kind: /^teacher\/.*: 401$/.test(error.message) ? "locked" : "error", I };
  }
  I = i18nFor(ctx);
  const crumbs = [
    [I.S("Home", "Inicio"), "/access-practice-lab/"],
    [I.S("Learning cycle", "Ciclo de aprendizaje"), ctx.route.id ? CYCLE : ""],
  ];
  if (!VIEWS[screen.kind]) {
    const message =
      screen.kind === "missing"
        ? I.T("We could not find that lesson.", "No encontramos esa lección.")
        : screen.kind === "locked"
          ? I.T("The teacher plan needs the teacher password. Reload the page and sign in.", "El plan docente necesita la contraseña docente. Recargue la página e inicie sesión.")
          : I.T(
            "This lesson did not load. Check your internet. Then try again.",
            "Esta lección no se cargó. Revisa tu internet. Luego inténtalo otra vez.",
          );
    return {
      title: I.S("Learning cycle", "Ciclo de aprendizaje"),
      html: html`${crumbsHTML(crumbs, { i18n: I })}
        <section class="panel">
          <h1>${I.T("Learning cycle", "Ciclo de aprendizaje")}</h1>
          <p>${message}</p>
          <p>
            <a class="btn btn-primary" href="${CYCLE}"
              >${I.T("All lessons", "Todas las lecciones")}</a
            >
          </p>
        </section>`,
    };
  }
  const args = withRecord(ctx);
  trackCycle(args);
  if (screen.kind === "student" && args.stage && !ui.deepLinked) {
    ui.deepLinked = true;
    args.record.stage = args.stage;
    saveCycle(args.data);
  }
  if (screen.kind === "demo") crumbs.push([I.S("Demonstration", "Demostración"), ""]);
  else if (screen.lesson) crumbs.push([I.S(screen.lesson.title.en, screen.lesson.title.es), ""]);
  const lessonTitle = screen.lesson
    ? I.S(screen.lesson.title.en, screen.lesson.title.es)
    : I.S("Learning cycle", "Ciclo de aprendizaje");
  const prefix = TITLES[screen.kind] ? `${I.S(...TITLES[screen.kind])}: ` : "";
  return {
    title: `${prefix}${lessonTitle}`,
    html: html`${crumbsHTML(crumbs, { i18n: I })}
      <div
        class="cy cy-view-${screen.kind}${screen.lesson ? ` cy-${screen.lesson.discipline}` : ""}"
      >
        ${VIEWS[screen.kind](args)}
      </div>`,
  };
}

export function mount(root) {
  for (const el of root.querySelectorAll("details[data-cy-fold]")) {
    const open = ui.folds[el.dataset.cyFold];
    if (open !== undefined) el.open = open;
  }
  if (!ui.focus) return;
  const el = root.querySelector(ui.focus);
  const scroll = ui.scroll;
  ui.focus = "";
  ui.scroll = false;
  // main.js restores focus to the pressed control after this runs; move to the new content on the next tick.
  if (el)
    queueMicrotask(() => {
      el.focus({ preventScroll: true });
      el.scrollIntoView({ block: scroll ? "start" : "nearest" });
    });
}

export async function onClick(e, ctx) {
  const button = e.target.closest("[data-cy]");
  if (!button || !screen) return false;
  const parts = button.dataset.cy.split(":");
  // Radios keep their native behaviour; their value is saved and the screen is not redrawn.
  const args = { ...withRecord(ctx), root: document.getElementById("app") };
  let result = false;
  if (screen.kind === "demo" && parts[0] === "demo") {
    ui.demoStep = Number(parts[1]);
    result = true;
  } else if (screen.kind === "student") result = studentAction(parts, args);
  else if (screen.kind === "teacher") result = await teacherAction(parts, args);
  else if (screen.kind === "family") result = await familyAction(parts, args);
  else if (screen.kind === "growth") result = growthAction(parts, args);
  if (screen.lesson && screen.kind !== "demo") saveCycle(args.data);
  if (result) ctx.rerender();
  return true;
}

export function onInput(e) {
  const area = e.target.closest?.("[data-cy-input]");
  if (!area || !screen?.lesson) return;
  const task = area.dataset.cyInput;
  ui.text[task] = area.value;
  // Saved as it is typed, so closing the tab before pressing Check loses nothing.
  const data = loadCycle();
  lessonRecord(data, screen.lesson.id).answers[`wip:${task}`] = area.value.slice(0, MAX_TEXT);
  saveCycle(data);
}

export async function onChange(e, ctx) {
  const files = e.target.closest?.("[data-cy-files]");
  if (!files) return;
  const count = await readEvidenceFiles(files.files, ui, [...LESSON_IDS], i18nFor(ctx));
  if (count) ui.learner = 0;
  ctx.rerender();
}

export function unmount() {
  endVisit();
  screen = null;
}
