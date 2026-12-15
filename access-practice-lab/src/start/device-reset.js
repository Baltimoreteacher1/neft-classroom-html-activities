// "Erase my work on this device", one control per role start page (students, families, the two Teacher Hub pages). The
// dialog lists exactly what goes and what stays before anything happens. Students and families share one scope's keys
// because their practice is the same saved practice; a family also has conference notes. A teacher's reset never touches
// student practice, and a student's never touches a teacher's plans, rosters or class codes.
//
// The clearing itself is the lab's own (reset.js startFresh through class/session.js signOutDevice, which stops class
// sync first, so an emptied device can never overwrite the copy a class keeps).
import { makeI18n } from "../i18n.js";
import { BASE, announce, ensureStylesheet, html, icon, storage, toHtml } from "../util.js";

// What learners leave behind on the site's other pages (lp/assets, stored as `lp:<name>`).
const LEARNER_LP = /^lp:(?:lesson|pos|done|wl|said|writing|draft|notes|mission|luma):/;
const FAMILY_LP = /^lp:family-(?:conference-(?:notes|draft)|talk-note)-/;
const TEACHER = /^(?:accessTeacher:|lp:workspace$|lp:strategies$)/;
// Teacher-owned values that live under the lab's own prefix: kept when a learner's work is erased, and erased with the
// teacher's. Class codes are the exception: the teacher dialog promises that they stay.
const TEACHER_LAB_WORK = [
  "accessPracticeLab:v1:wida:teacher-ratings",
  "accessPracticeLab:v1:book-teacher",
  "accessPracticeLab:v1:teacher-controls",
  "accessPracticeLab:v1:language-studio:teacher-bridge",
];
const TEACHER_IN_LAB = ["accessPracticeLabClass:v1:teacher-classes", ...TEACHER_LAB_WORK];

export const matchesScope = (scope, key) =>
  scope === "teacher" ? TEACHER.test(key) || TEACHER_LAB_WORK.includes(key) : LEARNER_LP.test(key) || (scope === "family" && FAMILY_LP.test(key));

export const RESET_TEXT = Object.freeze({
  student: {
    title: ["Erase my work on this device?", "¿Borrar mi trabajo en este dispositivo?"],
    gone: [
      ["Practice, answers, drafts and books", "Práctica, respuestas, borradores y libros"],
      ["Recordings you kept", "Grabaciones que guardaste"],
      ["Saved places in lessons", "Tu lugar guardado en las lecciones"],
      ["Your grade, your language and your class sign-in here", "Tu grado, tu idioma y tu entrada a la clase aquí"],
    ],
    stays: [
      "Work your class already has. To open your class again you need the class code and your student key.",
      "El trabajo que tu clase ya tiene. Para volver a entrar necesitas el código de clase y tu clave de estudiante.",
    ],
    open: ["Erase my work", "Borrar mi trabajo"],
    keep: ["Keep my work", "Conservar mi trabajo"],
  },
  family: {
    title: ["Erase what is saved on this device?", "¿Borrar lo que está guardado en este dispositivo?"],
    gone: [
      ["All practice, answers and recordings, for every child who uses this device", "Toda la práctica, las respuestas y las grabaciones de todos los niños que usan este dispositivo"],
      ["Your conference notes and questions", "Sus notas y preguntas para la conferencia"],
      ["The grade, language and family settings", "El grado, el idioma y los ajustes de la familia"],
    ],
    stays: [
      "Anything you printed or downloaded, and work a class already has.",
      "Lo que imprimió o descargó, y el trabajo que una clase ya tiene.",
    ],
    open: ["Erase saved work", "Borrar lo guardado"],
    keep: ["Keep it", "Conservarlo"],
  },
  teacher: {
    title: ["Erase teacher work on this device?", "¿Borrar el trabajo docente en este dispositivo?"],
    gone: [
      ["Interactive lessons, week plans and Strategy Studio work", "Lecciones interactivas, planes semanales y el trabajo de Strategy Studio"],
      ["Rosters, scores, groups and goals you entered", "Listas, puntajes, grupos y metas que usted ingresó"],
      ["Saved lesson pathways and Teacher Hub settings", "Rutas de lección guardadas y ajustes del Centro docente"],
    ],
    stays: [
      "Student practice on this device, your class codes, and anything you downloaded.",
      "La práctica de los estudiantes en este dispositivo, sus códigos de clase y lo que usted descargó.",
    ],
    open: ["Erase teacher work", "Borrar el trabajo docente"],
    keep: ["Keep my work", "Conservar mi trabajo"],
  },
});

/** The quiet line at the foot of a role page: where work lives, and the button that opens the dialog. */
export function deviceNoteHTML(I, scope) {
  return html`<p class="rs-device no-print">
    ${icon("save")}<span>${I.T("Saved only on this device.", "Se guarda solo en este dispositivo.")}</span>
    <button type="button" class="rs-link" data-device-reset="${scope}" aria-haspopup="dialog">${I.T(...RESET_TEXT[scope].open)}</button>
  </p>`;
}

/** Erase one scope. Returns the removed key names from the site's own stores (the lab clears its own). */
export async function eraseScope(scope, { store = storage, signOut } = {}) {
  const gone = store.keys().filter((key) => matchesScope(scope, key));
  if (scope !== "teacher") {
    const kept = TEACHER_IN_LAB.map((key) => [key, store.get(key)]).filter(([, v]) => v != null);
    const clear = signOut || (await import("../class/session.js")).signOutDevice;
    await clear();
    for (const [key, value] of kept) store.set(key, value);
  }
  for (const key of gone) store.remove(key);
  if (scope === "teacher")
    try {
      // A sample class opened in this tab (Strategy Studio demo mode) is teacher work too.
      for (const key of Object.keys(sessionStorage)) if (/^(?:accessTeacher:|lp:workspace)/.test(key)) sessionStorage.removeItem(key);
    } catch {}
  return gone;
}

/** Open the dialog. `after` is where the page goes once the work is gone. */
export async function openDeviceReset(scope, { I = makeI18n("en"), after = `${BASE}/` } = {}) {
  const text = RESET_TEXT[scope];
  if (!text) return;
  await ensureStylesheet("role-start.css");
  const opener = document.activeElement;
  const d = document.createElement("dialog");
  d.className = "rs-dialog";
  d.setAttribute("aria-labelledby", "rsResetTitle");
  d.innerHTML = toHtml(html`<form method="dialog">
    <h2 id="rsResetTitle">${I.T(...text.title)}</h2>
    <p><strong>${I.T("This is erased:", "Se borra:")}</strong></p>
    <ul>${text.gone.map((t) => html`<li>${I.T(...t)}</li>`)}</ul>
    <p><strong>${I.T("This stays:", "Se conserva:")}</strong> ${I.T(...text.stays)}</p>
    <p>${I.T("You cannot undo this.", "Esto no se puede deshacer.")}</p>
    <p class="rs-dialog-actions">
      <button type="submit" value="cancel" class="btn btn-primary" autofocus>${I.T(...text.keep)}</button>
      <button type="button" class="btn" data-rs-erase>${I.T(...text.open)}</button>
    </p>
    <p role="status" data-rs-status></p>
  </form>`);
  document.body.append(d);
  d.addEventListener("close", () => {
    d.remove();
    if (opener?.isConnected) opener.focus();
  });
  d.querySelector("[data-rs-erase]").addEventListener("click", async () => {
    for (const b of d.querySelectorAll("button")) b.disabled = true;
    const working = I.S("Erasing…", "Borrando…");
    d.querySelector("[data-rs-status]").textContent = working;
    announce(working, { toast: false });
    await eraseScope(scope);
    location.assign(after);
  });
  d.showModal();
}
