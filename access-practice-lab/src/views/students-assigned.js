// "From your teacher": the one place a student meets assigned work. On the Student Hub it is either the to-do list
// (joined a class) or a single class-code box (not joined). On an assigned activity, and at the end of a practice set,
// it is the strip that leads to the next assigned item. Reads only what this device already knows, then asks the class
// for a fresh list (class/next-step.js holds the rules).
// ES-REVIEW: the Spanish in this file is a machine-assisted draft and has not had a native-speaker review.
import { classInfo } from "../../../shared/class-platform/client.js";
import { currentAssignments, languageSummary, loadLink, setAssignments } from "../class/link.js";
import { assignedLabel, assignedProgress, assignmentCompleted, classKey } from "../class/assigned-progress.js";
import { nextStepModel } from "../class/next-step.js";
import { i18nFor } from "../i18n.js";
import { BASE, html, icon, raw, rawText } from "../util.js";
import { activityCover, iconCover } from "./students-art.js";

const SHOWN = 3;
const ACTIVITY_PATH = /\/(Listening|Reading|Speaking|Writing)\/[A-C]\/([\w-]+)(?:\?|$)/;

/** The learner's released assignments from this device, or null when they have not joined a class. */
function model() {
  const link = loadLink();
  if (!link) return null;
  const assignments = currentAssignments();
  const done = languageSummary({ assignmentIds: assignments.map((a) => a.id) }).assignmentsDone;
  const view = assignedProgress(assignments, done);
  return { link, view, key: classKey(link.code), ...nextStepModel(assignments, done) };
}

// Progress medallion (rive/progress/). The static SVG is the whole experience without Rive; the host states the same
// fact in words. The stamp memory lives in this module only, so the first look of a session never stamps and nothing
// new is saved.
const R = 56;
const PIPS = [96, 120, 144];
const seen = new Map(); // class key -> the view this page session last showed
const decided = new Map(); // class key -> whether that look stamped (a redraw of the same look keeps it)
const live = new Map(); // host -> controller
let stage = null;
const loadStage = () => (stage ||= import("/assets/rive/rive-stage.js").catch(() => null));

const figureHTML = (I, v, key) => {
  const pct = Math.round(v.progress * 1000) / 10;
  const pips = PIPS.map(
    (x, i) => `<circle class="pr-pip${v.level > i ? " is-lit" : ""}" cx="${x}" cy="160" r="7"/>`,
  ).join("");
  const svg = raw(
    `<svg class="pr-svg" viewBox="0 0 240 180" width="240" height="180" aria-hidden="true" focusable="false">` +
      `<circle class="pr-track" cx="120" cy="82" r="${R}"/>` +
      `<circle class="pr-arc" cx="120" cy="82" r="${R}" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 120 82)"/>` +
      `<circle class="pr-disc" cx="120" cy="82" r="34"/>` +
      `<path class="pr-star" d="M120 62 L125.9 73.9 L139 75.8 L129.5 85.1 L131.8 98.2 L120 92 L108.2 98.2 L110.5 85.1 L101 75.8 L114.1 73.9 Z"/>` +
      pips +
      `</svg>`,
  );
  return html`<figure class="pr-figure stu-progress">
    <div
      class="pr-stage"
      role="img"
      aria-label="${assignedLabel(I.S, v)}"
      data-assigned-progress="${key}"
      data-progress="${String(v.progress)}"
      data-level="${String(v.level)}"
    >
      ${svg}
    </div>
    <figcaption class="pr-caption" aria-hidden="true">
      ${I.T(`${v.done} of ${v.total} done`, `${v.done} de ${v.total} hechas`)}
    </figcaption>
  </figure>`;
};

/** Draw Rive over every medallion in `host`, fire the stamp when an assignment finished since the last look. */
function hydrate(host, redraw = false) {
  for (const [h, ctl] of live)
    if (!h.isConnected || host.contains(h)) {
      ctl.dispose();
      live.delete(h);
    }
  const el = host.querySelector("[data-assigned-progress]");
  const m = model();
  if (!el || !m?.view) return;
  const stamp = redraw ? decided.get(m.key) === true : assignmentCompleted(seen.get(m.key), m.view);
  if (!redraw) {
    seen.set(m.key, m.view);
    decided.set(m.key, stamp);
  }
  if (stamp) el.dataset.stamp = "earned"; // the host's own decision, readable without Rive
  const ctl = { inner: null, disposed: false, dispose() { this.disposed = true; this.inner?.dispose(); } };
  live.set(el, ctl);
  loadStage().then((s) => {
    if (!s || ctl.disposed || !el.isConnected) return;
    ctl.inner = s.mountRiveAsset(el, "progress", {
      fallback: el.querySelector("svg"),
      values: { progress: m.view.progress, level: m.view.level },
    });
    if (stamp) ctl.inner.ready.then((on) => on && !ctl.disposed && ctl.inner.fire("stamp"));
  });
}

const dueText = (I, due) => {
  const [y, m, d] = due.split("-").map(Number);
  const shown = new Intl.DateTimeFormat(I.spanish ? "es" : "en", {
    month: "short",
    day: "numeric",
  }).format(new Date(y, m - 1, d));
  return I.S(`Due ${shown}`, `Para el ${shown}`);
};

const coverFor = (path) => {
  const [, domain, id] = ACTIVITY_PATH.exec(path) || [];
  if (!id) return Promise.resolve(iconCover("games", "classroom"));
  const band = /[?&]grades=([\w-]+)/.exec(path)?.[1] || "6-8";
  return activityCover({ id, band, domain });
};

const codeHTML = (I) =>
  html`<section class="stu-teacher is-code" aria-labelledby="stuTeacherTitle">
    <div>
      <h2 id="stuTeacherTitle">${I.T("Open my assignment", "Abrir mi tarea")}</h2>
      <p id="stuOpenHelp">
        ${I.T("Your teacher gives you a class code or a link. Type the code or paste the link.", "Tu maestro o maestra te da un código de clase o un enlace. Escribe el código o pega el enlace.")}
      </p>
    </div>
    <form action="${BASE}/class" method="get" class="stu-code-form" data-open-assignment>
      <label class="visually-hidden" for="stuClassCode"
        >${I.S("Class code or link", "Código de clase o enlace")}</label
      >
      <input
        id="stuClassCode"
        name="join"
        maxlength="2000"
        autocomplete="off"
        autocapitalize="off"
        aria-describedby="stuOpenHelp"
        spellcheck="false"
        required
        placeholder="${I.S("Code or link", "Código o enlace")}"
      />
      <button type="submit" class="btn btn-primary">
        ${I.T("Go", "Ir")} ${icon("arrow-right")}
      </button>
    </form>
    <p class="rs-open-error" id="stuOpenError" data-open-error hidden></p>
  </section>`;

async function listHTML(I, m) {
  const cards = await Promise.all(
    m.todo.slice(0, SHOWN).map(async (a) => ({ ...a, art: await coverFor(a.path) })),
  );
  const more = m.remaining - cards.length;
  return html`<section class="stu-teacher is-list" aria-labelledby="stuTeacherTitle">
    <div class="stu-teacher-head">
      <h2 id="stuTeacherTitle">${I.T("From your teacher", "De tu maestro o maestra")}</h2>
      <a class="stu-teacher-all" href="${BASE}/class">
        ${more > 0 ? I.T(`See ${more} more`, `Ver ${more} más`) : I.T("My class", "Mi clase")}
        ${icon("arrow-right")}
      </a>
    </div>
    ${m.view ? figureHTML(I, m.view, m.key) : ""}
    ${
      cards.length
        ? html`<ul class="stu-cards" role="list">
            ${cards.map(
              (a) =>
                html`<li>
                  <a class="stu-card" href="${a.path}" data-student-assigned-item="${a.id}">
                    ${a.art}
                    <span class="stu-card-body">
                      <strong lang="en">${a.title || a.id}</strong>
                      <span class="stu-card-meta"
                        >${a.due ? dueText(I, a.due) : I.T("To do", "Por hacer")}</span
                      >
                    </span>
                    <span class="stu-card-go"
                      >${I.T("Start", "Empezar")} ${icon("arrow-right")}</span
                    >
                  </a>
                </li>`,
            )}
          </ul>`
        : html`<p class="stu-teacher-empty">
            ${m.allDone ? I.T("All your assigned work is done. Nice work!", "Terminaste toda tu tarea. ¡Buen trabajo!") : I.T("Nothing assigned right now. Pick anything below.", "No hay tareas por ahora. Elige algo abajo.")}
          </p>`
    }
  </section>`;
}

/** The hub panel for this learner. */
export async function assignedHTML(I) {
  const m = model();
  return m ? listHTML(I, m) : codeHTML(I);
}

/** After the hub paints: fetch the class's current list and redraw the panel. Offline keeps the saved list. */
export async function mountAssigned(host, ctx, { fetchImpl = (...a) => fetch(...a) } = {}) {
  const link = loadLink();
  if (!host || !link) return;
  hydrate(host);
  const info = await classInfo(link.code, fetchImpl).catch(() => ({ ok: false }));
  if (!info.ok || !host.isConnected) return;
  setAssignments(info.assignments);
  const next = rawText(await assignedHTML(i18nFor(ctx)));
  if (!host.isConnected) return;
  host.innerHTML = next;
  hydrate(host, true);
}

/**
 * The strip on an assigned activity (`id`) or after a practice set (no id): where to go next. Empty for anything that
 * is not assigned work.
 */
export function assignedStripHTML(I, id = "") {
  const m = model();
  if (!m?.total) return "";
  const mine = currentAssignments().some((a) => a.id === id);
  if (id && !mine) return "";
  const next = m.todo.find((a) => a.id !== id);
  const thisDone = Boolean(id) && !m.todo.some((a) => a.id === id);
  return html`<nav
    class="stu-strip no-print"
    aria-label="${I.S("Assigned work", "Tarea asignada")}"
  >
    <span class="stu-strip-label">
      ${icon("classroom")}
      ${thisDone ? I.T("Done!", "¡Listo!") : I.T("From your teacher", "De tu maestro o maestra")}
      <span class="stu-strip-count"
        >${I.T(`${m.doneCount} of ${m.total} done`, `${m.doneCount} de ${m.total} hechas`)}</span
      >
    </span>
    ${
      next && (thisDone || !id)
        ? html`<a class="btn btn-primary" href="${next.path}" data-assigned-next>
            ${I.T("Next assigned", "Siguiente tarea")}:
            <span lang="en">${next.title || next.id}</span> ${icon("arrow-right")}
          </a>`
        : html`<a class="stu-strip-link" href="${BASE}/class"
            >${I.T("My assignments", "Mis tareas")}</a
          >`
    }
  </nav>`;
}
