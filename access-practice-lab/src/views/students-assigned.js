// "From your teacher": the one place a student meets assigned work. On the Student Hub it is either the to-do list
// (joined a class) or a single class-code box (not joined). On an assigned activity, and at the end of a practice set,
// it is the strip that leads to the next assigned item. Reads only what this device already knows, then asks the class
// for a fresh list (class/next-step.js holds the rules).
// ES-REVIEW: the Spanish in this file is a machine-assisted draft and has not had a native-speaker review.
import { classInfo } from "../../../shared/class-platform/client.js";
import { currentAssignments, languageSummary, loadLink, setAssignments } from "../class/link.js";
import { nextStepModel } from "../class/next-step.js";
import { i18nFor } from "../i18n.js";
import { BASE, html, icon, rawText } from "../util.js";
import { activityCover, iconCover } from "./students-art.js";

const SHOWN = 3;
const ACTIVITY_PATH = /\/(Listening|Reading|Speaking|Writing)\/[A-C]\/([\w-]+)(?:\?|$)/;

/** The learner's released assignments from this device, or null when they have not joined a class. */
function model() {
  const link = loadLink();
  if (!link) return null;
  const assignments = currentAssignments();
  const done = languageSummary({ assignmentIds: assignments.map((a) => a.id) }).assignmentsDone;
  return { link, ...nextStepModel(assignments, done) };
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
      <h2 id="stuTeacherTitle">${I.T("From your teacher", "De tu maestro o maestra")}</h2>
      <p>
        ${I.T("Type your class code to see your work.", "Escribe tu código de clase para ver tu trabajo.")}
      </p>
    </div>
    <form action="${BASE}/class" method="get" class="stu-code-form">
      <label class="visually-hidden" for="stuClassCode"
        >${I.S("Class code", "Código de clase")}</label
      >
      <input
        id="stuClassCode"
        name="join"
        maxlength="12"
        autocomplete="off"
        autocapitalize="characters"
        spellcheck="false"
        required
        placeholder="${I.S("Class code", "Código de clase")}"
      />
      <button type="submit" class="btn btn-primary">
        ${I.T("Go", "Ir")} ${icon("arrow-right")}
      </button>
    </form>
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
  const info = await classInfo(link.code, fetchImpl).catch(() => ({ ok: false }));
  if (!info.ok || !host.isConnected) return;
  setAssignments(info.assignments);
  const next = rawText(await assignedHTML(i18nFor(ctx)));
  if (host.isConnected) host.innerHTML = next;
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
      ${thisDone ? I.T("Done! Saved for your teacher.", "¡Listo! Guardado para tu maestro o maestra.") : I.T("From your teacher", "De tu maestro o maestra")}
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
