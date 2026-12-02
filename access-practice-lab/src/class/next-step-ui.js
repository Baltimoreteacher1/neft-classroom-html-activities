// The "Your next step" tile on the student home (views/home-start.js, views/home.js). A learner who joined a class sees
// the one thing to do next, how long it takes when the lab knows, and how many are done, without opening /class first.
// It reads only what is already on this device (the saved assignment list and the done set), then asks the class for a
// fresh list once the page is up. If the class cannot be reached the saved list stays and a quiet note says so.
// ES-REVIEW: the Spanish in this file is a machine-assisted draft and has not had a native-speaker review.
import { classInfo } from "../../../shared/class-platform/client.js";
import { bandRows } from "../content.js";
import { i18nFor } from "../i18n.js";
import { BASE, announce, html, icon, rawText } from "../util.js";
import { assignmentBand } from "./assign.js";
import { currentAssignments, languageSummary, loadLink, setAssignments } from "./link.js";
import { nextStepModel } from "./next-step.js";

/** Minutes for an activity assignment, from the lab's own content index; null for anything it cannot find. */
export async function minutesFor(assignment) {
  if (!assignment) return null;
  try {
    const rows = await bandRows(assignmentBand(assignment.path));
    const minutes = rows.find((r) => r.id === assignment.id)?.minutes;
    return Number.isFinite(minutes) && minutes > 0 ? minutes : null;
  } catch {
    return null;
  }
}

/** The tile's data from this device alone. No network. */
export async function loadNextStep(now = Date.now()) {
  if (!loadLink()) return null;
  const assignments = currentAssignments();
  const done = languageSummary({ assignmentIds: assignments.map((a) => a.id) }).assignmentsDone;
  const model = nextStepModel(assignments, done, now);
  if (!model.total) return null;
  return { ...model, minutes: await minutesFor(model.next) };
}

const dueText = (I, due) => {
  const [y, m, d] = due.split("-").map(Number);
  const shown = new Intl.DateTimeFormat(I.spanish ? "es" : "en", {
    month: "short",
    day: "numeric",
  }).format(new Date(y, m - 1, d));
  return I.S(`due ${shown}`, `para el ${shown}`);
};

/** The tile. `offline` adds the "saved list" note. Returns nothing when the learner has no assignments. */
export function nextStepHTML(I, model, { offline = false } = {}) {
  if (!model) return "";
  const { next, total, doneCount, minutes, allDone, overdue } = model;
  return html`<section class="lph-next" aria-labelledby="lphNextTitle" data-next-step>
    <p class="lph-label">${I.T("Assigned by your teacher", "Asignado por tu maestro o maestra")}</p>
    <h2 id="lphNextTitle">
      ${allDone ? I.T("All assigned work is done", "Terminaste toda la tarea asignada") : I.T("Your next step", "Tu próximo paso")}
    </h2>
    ${
      allDone
        ? html`<p class="lph-why">
              ${I.T("Nice work. Check My class for anything new.", "Buen trabajo. Mira Mi clase por si hay algo nuevo.")}
            </p>
            <a class="btn btn-big lph-go" href="${BASE}/class"
              >${I.T("Open My class", "Abrir Mi clase")}${icon("arrow-right")}</a
            >`
        : html`<p class="lph-next-task">${next.title || next.id}</p>
            <p class="fine lph-next-meta">
              ${[minutes ? I.S(`About ${minutes} minutes`, `Unos ${minutes} minutos`) : "", next.due ? dueText(I, next.due) : "", overdue ? I.S("a little late is fine", "un poco tarde está bien") : ""].filter(Boolean).join(" · ") || I.S("A short one", "Una corta")}
              · ${I.S("no timer", "sin cronómetro")}
            </p>
            <a class="btn btn-primary btn-big lph-go" data-next-step-go href="${next.path}"
              >${I.T("Start", "Empezar")}<span class="visually-hidden"
                >: ${next.title || next.id}</span
              >${icon("arrow-right")}</a
            >`
    }
    <p class="lph-next-progress" id="lphNextProgress">
      <progress
        max="${total}"
        value="${doneCount}"
        aria-labelledby="lphNextProgressText"
      ></progress>
      <span id="lphNextProgressText"
        >${I.T(`${doneCount} of ${total} done`, `${doneCount} de ${total} hechas`)}</span
      >
    </p>
    ${offline ? html`<p class="fine lph-next-offline" data-next-offline>${I.T("You are offline. This is the list saved on this device.", "No tienes conexión. Esta es la lista guardada en este dispositivo.")}</p>` : ""}
  </section>`;
}

let live = 0;

/** Home mount: ask the class for a fresh list and redraw the tile when it changed. Offline keeps the saved list. */
export async function mountNextStep(root, ctx, { fetchImpl = (...a) => fetch(...a) } = {}) {
  const host = root.querySelector("#lphNextHost");
  const link = loadLink();
  if (!host || !link) return;
  const I = i18nFor(ctx);
  const token = ++live;
  const draw = async (offline) => {
    const model = await loadNextStep();
    if (token !== live || !host.isConnected) return;
    const before = host.querySelector("[data-next-step-go]")?.getAttribute("href");
    const node = document.createElement("div");
    node.innerHTML = rawText(nextStepHTML(I, model, { offline }));
    host.replaceChildren(...node.childNodes);
    const after = host.querySelector("[data-next-step-go]")?.getAttribute("href");
    if (before && after && before !== after)
      announce(I.S("Your next step changed.", "Tu próximo paso cambió."), { toast: false });
  };
  const info = await classInfo(link.code, fetchImpl).catch(() => ({ ok: false }));
  if (info.ok) setAssignments(info.assignments);
  await draw(!info.ok);
}

export const unmountNextStep = () => {
  live++;
};
