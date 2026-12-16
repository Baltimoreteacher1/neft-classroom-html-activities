// Assigning site activities, reading student work, and class reports.
import { ask, change, confirmHtml, countDone, draw, go, s } from "./classroom.js";
import { STATUS } from "./classroom-students.js";
import {
  api,
  className,
  DOMAIN,
  day,
  download,
  esc,
  problem,
  say,
  t,
  titleOf,
  when,
} from "./kit.js";

const LEVEL = {
  full: () => t("You will see the student’s answers", "Verá las respuestas del estudiante"),
  save: () =>
    t(
      "Saves the student’s place. They write you a note",
      "Guarda el avance. El estudiante le escribe una nota",
    ),
  open: () =>
    t(
      "Does not save answers. They write you a note",
      "No guarda respuestas. El estudiante le escribe una nota",
    ),
};
const SUPPORT = () => [
  ["", t("Student’s choice", "El estudiante elige")],
  ["more", t("More help", "Más ayuda")],
  ["some", t("Some help", "Algo de ayuda")],
  ["independent", t("On their own", "Sin ayuda")],
];
let catalog = null;
async function loadCatalog() {
  if (catalog) return;
  const data = await fetch("/shared/accounts/activities.json")
    .then((r) => r.json())
    .catch(() => ({ surfaces: [], items: [] }));
  const DOMAINS = {
    Listening: "listening",
    Speaking: "speaking",
    Reading: "reading",
    Writing: "writing",
    "Model-Test": "mixed",
  };
  catalog = [
    ...data.surfaces.map((x) => ({ ...x, title: x.en, titleEs: x.es })),
    ...data.items.map(([id, title]) => {
      const [, band, domain] = id.split(":");
      return {
        id,
        title,
        titleEs: title,
        bands: [{ K: "K-2", 1: "K-2", "2-3": "K-2" }[band] ?? band],
        domains: [DOMAINS[domain]],
        level: "full",
        lab: true,
      };
    }),
  ];
}
const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
function found() {
  const { q = "", domain = "", band = "" } = s.picker;
  const words = plain(q).split(/\s+/).filter(Boolean);
  return catalog.filter(
    (x) =>
      (!domain || x.domains.includes(domain)) &&
      (!band || x.bands.includes(band)) &&
      words.every((w) => plain(`${x.title} ${x.titleEs}`).includes(w)),
  );
}

/* ---------- assign ---------- */
export async function startAssign(id = "") {
  await loadCatalog();
  const activity = id ? catalog.find((x) => x.id === id) : null;
  s.picker = { activity, band: s.home.classes.find((c) => c.id === s.classId)?.gradeBand ?? "" };
  if (id && !activity) problem("invalid-assignment");
  await go("assignments");
}
const resultsHtml = () => {
  const list = found();
  return `<p class="ac-meta" role="status">${t(`${list.length} activities`, `${list.length} actividades`)}${list.length > 40 ? t(". Showing 40. Type to narrow.", ". Se muestran 40. Escriba para buscar.") : ""}</p><ul class="ac-rows">${list
    .slice(0, 40)
    .map(
      (x) =>
        `<li class="ac-row"><div><strong>${esc(titleOf(x))}</strong><span class="ac-meta">${esc(
          [
            x.domains
              .map((d) => DOMAIN[d]?.())
              .slice(0, 2)
              .join(", "),
            LEVEL[x.level](),
          ]
            .filter(Boolean)
            .join(" · "),
        )}</span></div><button type="button" class="btn small secondary" data-act="choose" data-id="${esc(x.id)}" aria-label="${esc(`${t("Choose", "Elegir")}: ${titleOf(x)}`)}">${t("Choose", "Elegir")}</button></li>`,
    )
    .join("")}</ul>`;
};
function assignHtml() {
  const { activity } = s.picker;
  const options = (list, value) =>
    list
      .map(([v, l]) => `<option value="${v}"${v === value ? " selected" : ""}>${l}</option>`)
      .join("");
  if (!activity)
    return `<section class="ac-panel"><h3 id="pick-title" tabindex="-1">${t("Choose an activity", "Elija una actividad")}</h3><div class="ac-tools">
      <label class="ac-field"><span>${t("Search", "Buscar")}</span><input type="search" data-input="find" value="${esc(s.picker.q ?? "")}"></label>
      <label class="ac-field"><span>${t("Skill", "Destreza")}</span><select data-change="findDomain">${options(
        [
          ["", t("Any", "Cualquiera")],
          ...Object.entries(DOMAIN)
            .slice(0, 4)
            .map(([id, name]) => [id, name()]),
        ],
        s.picker.domain ?? "",
      )}</select></label>
      <label class="ac-field"><span>${t("Grades", "Grados")}</span><select data-change="findBand">${options(
        [
          ["", t("Any", "Cualquiera")],
          ["K-2", "K–2"],
          ["3-5", "3–5"],
          ["6-8", "6–8"],
        ],
        s.picker.band ?? "",
      )}</select></label></div>
      <div data-results>${resultsHtml()}</div><button type="button" class="btn ghost" data-act="assignStop">${t("Cancel", "Cancelar")}</button></section>`;
  const { students, groups } = s.detail;
  const others = s.home.classes.filter((c) => !c.archivedAt && c.id !== s.classId);
  return `<section class="ac-panel"><h3 id="pick-title" tabindex="-1">${t("Assign", "Asignar")}: ${esc(titleOf(activity))}</h3><p class="ac-meta">${LEVEL[activity.level]()} · <button type="button" class="ac-link" data-act="assignNew">${t("Choose a different one", "Elegir otra")}</button></p>
    <form data-form="assign" class="ac-form"><fieldset class="ac-set"><legend>${t("Who is it for?", "¿Para quién es?")}</legend>
      <label class="ac-check"><input type="radio" name="who" value="class" checked> <span>${t("The whole class", "Toda la clase")}</span></label>
      <label class="ac-check"><input type="radio" name="who" value="some"> <span>${t("Only the groups and students I check", "Solo los grupos y estudiantes que marque")}</span></label>
      <div class="ac-checks" data-who-list>${groups.map((g) => `<label class="ac-check"><input type="checkbox" name="group" value="${esc(g.id)}"> <span>${esc(g.name)} (${t("group", "grupo")})</span></label>`).join("")}${students.map((p) => `<label class="ac-check"><input type="checkbox" name="student" value="${esc(p.id)}"> <span>${esc(p.alias)}</span></label>`).join("")}</div></fieldset>
      ${others.length ? `<fieldset class="ac-set"><legend>${t("Also give it to these whole classes", "Dar también a estas clases completas")}</legend>${others.map((c) => `<label class="ac-check"><input type="checkbox" name="also" value="${esc(c.id)}"> <span>${esc(className(c))}</span></label>`).join("")}</fieldset>` : ""}
      <label class="ac-field"><span>${t("Directions (optional)", "Instrucciones (opcional)")}</span><textarea name="instructions" rows="3" maxlength="600"></textarea></label>
      <label class="ac-field"><span>${t("Due date (optional)", "Fecha de entrega (opcional)")}</span><input type="date" name="due"></label>
      <label class="ac-field"><span>${t("Help level", "Nivel de ayuda")}</span><select name="support">${options(SUPPORT(), "")}</select></label>
      <label class="ac-check"><input type="checkbox" name="needsSubmission" checked> <span>${t("Students turn it in to me", "Los estudiantes me lo entregan")}</span></label>
      <label class="ac-check"><input type="checkbox" name="allowResubmit" checked> <span>${t("They can turn in a better version", "Pueden entregar una versión mejor")}</span></label>
      <div class="ac-actions"><button class="btn" type="submit">${t("Assign it", "Asignar")}</button><button type="button" class="btn ghost" data-act="assignStop">${t("Cancel", "Cancelar")}</button></div></form></section>`;
}
const standing = (p) =>
  p.submissionId
    ? `${t("turned in", "entregado")} (${STATUS[p.status]()})`
    : p.completedAt
      ? t("finished, not turned in", "terminado, sin entregar")
      : p.practicedAt
        ? t("started", "empezado")
        : t("not started", "sin empezar");

export function assignmentsView() {
  const list = s.assignments.assignments;
  return `<h2 id="view-title" tabindex="-1">${t("Assignments", "Actividades")}</h2>
  ${s.picker ? assignHtml() : `<button type="button" class="btn" data-act="assignNew">${t("Assign an activity", "Asignar una actividad")}</button>`}
  ${list.length ? "" : `<p>${t("Nothing assigned yet. You can also press Assign to class at the top of any activity page.", "Todavía no hay nada asignado. También puede pulsar Asignar a la clase arriba en cualquier actividad.")}</p>`}
  ${list
    .map(
      (
        a,
      ) => `<article class="ac-panel"><h3>${esc(a.title)}</h3><p class="ac-meta">${esc([DOMAIN[a.domain]?.(), a.audience === "class" ? t("whole class", "toda la clase") : t("some students", "algunos estudiantes"), a.dueAt ? `${t("due", "entrega")} ${day(a.dueAt)}` : t("no due date", "sin fecha"), `${countDone(a)} ${t("of", "de")} ${a.students.length} ${t("done", "hechas")}`].filter(Boolean).join(" · "))}</p>${a.instructions ? `<p class="ac-keep">${esc(a.instructions)}</p>` : ""}
      <details><summary>${t("See each student", "Ver a cada estudiante")}</summary><ul class="ac-rows">${a.students.map((p) => `<li class="ac-row"><div><strong>${esc(p.alias)}</strong><span class="ac-meta">${standing(p)}${p.total ? ` · ${p.correct} ${t("of", "de")} ${p.total}` : ""}</span></div>${p.submissionId ? `<button type="button" class="btn small secondary" data-act="openWork" data-id="${esc(p.submissionId)}" aria-label="${esc(`${t("Open work", "Abrir trabajo")}: ${p.alias}`)}">${t("Open work", "Abrir trabajo")}</button>` : ""}</li>`).join("")}</ul></details>
      ${confirmHtml(a.id)}<div class="ac-actions"><a class="btn small secondary" href="${esc(a.href)}">${t("Open the activity", "Abrir la actividad")}</a><button type="button" class="btn small secondary" data-act="copyLink" data-id="${esc(a.id)}">${t("Copy student link", "Copiar enlace para estudiantes")}</button><button type="button" class="btn small secondary" data-act="close" data-id="${esc(a.id)}">${t("Close", "Cerrar")}</button></div></article>`,
    )
    .join("")}`;
}

/* ---------- reading work ---------- */
export function reviewView() {
  const list = s.review.submissions;
  return `<h2 id="view-title" tabindex="-1">${t("Student work", "Trabajos de estudiantes")}</h2>
  <label class="ac-check"><input type="checkbox" data-change="showAll"${s.filter.all ? " checked" : ""}> <span>${t("Show work I already read", "Mostrar trabajos que ya leí")}</span></label>
  ${list.length ? `<ul class="ac-rows">${list.map((x) => `<li class="ac-row"><div><strong>${esc(x.alias)}</strong> ${esc(x.title)}<span class="ac-meta">${t("version", "versión")} ${x.attempt} · ${when(x.submittedAt)} · ${STATUS[x.status]()}</span></div><button type="button" class="btn small" data-act="openWork" data-id="${esc(x.id)}" aria-label="${esc(`${t("Read", "Leer")}: ${x.alias}, ${x.title}`)}">${t("Read", "Leer")}</button></li>`).join("")}</ul>` : `<p>${t("Nothing to read right now.", "No hay nada por leer en este momento.")}</p>`}`;
}
const KIND = {
  writing: () => t("Writing", "Escritura"),
  plan: () => t("Plan", "Plan"),
  "spoken-notes": () => t("What they said (typed)", "Lo que dijo (escrito)"),
  retell: () => t("Retell", "Vuelve a contar"),
  notes: () => t("Notes", "Notas"),
  answer: () => t("Answer", "Respuesta"),
  reflection: () => t("Reflection", "Reflexión"),
  transfer: () => t("New task", "Tarea nueva"),
};
export const RUBRIC = {
  meaning: () => t("The message is clear", "El mensaje es claro"),
  details: () => t("Details and reasons", "Detalles y razones"),
  language: () => t("Words and sentences", "Palabras y oraciones"),
  conventions: () => t("Spelling and punctuation", "Ortografía y puntuación"),
};
const RATINGS = () => [
  ["", t("Not rated", "Sin calificar")],
  ["1", t("Starting", "Comenzando")],
  ["2", t("Growing", "Avanzando")],
  ["3", t("Strong", "Fuerte")],
  ["4", t("Very strong", "Muy fuerte")],
];
function versionHtml(v, label) {
  const { items, result } = v.work;
  return `<article class="ac-panel"><h3>${label}</h3><p class="ac-meta">${when(v.submittedAt)}${result ? ` · ${result.correct} ${t("of", "de")} ${result.total} ${t("right", "correctas")}` : ""}</p>
    ${items.map((i) => `<figure class="ac-work"><figcaption>${KIND[i.kind]?.() ?? ""}</figcaption><blockquote class="ac-keep">${esc(i.text)}</blockquote></figure>`).join("")}
    ${v.response ? `<figure class="ac-work"><figcaption>${t("Note to you", "Nota para usted")}</figcaption><blockquote class="ac-keep">${esc(v.response)}</blockquote></figure>` : ""}
    ${!items.length && !v.response ? `<p>${t("Finished, with no written answer.", "Terminado, sin respuesta escrita.")}</p>` : ""}
    ${v.feedback.map((f) => `<div class="ac-note"><p class="ac-meta">${t("Your feedback", "Sus comentarios")} · ${when(f.createdAt)}${f.seenAt ? ` · ${t("student saw it", "el estudiante lo vio")}` : ""}</p><p class="ac-keep">${esc(f.body)}</p></div>`).join("")}</article>`;
}
export function submissionView() {
  const { learner, assignment, versions } = s.open;
  const last = versions.at(-1);
  const before = versions.at(-2);
  return `<p><button type="button" class="ac-link" data-tab="review">${t("Back to student work", "Volver a los trabajos")}</button></p><h2 id="view-title" tabindex="-1">${esc(learner.alias)}: ${esc(assignment.title)}</h2>${assignment.instructions ? `<p class="ac-keep">${esc(assignment.instructions)}</p>` : ""}
  <div class="${before ? "ac-split" : ""}">${before ? versionHtml(before, `${t("Before", "Antes")} (${before.attempt})`) : ""}${versionHtml(last, before ? `${t("Now", "Ahora")} (${last.attempt})` : t("Version 1", "Versión 1"))}</div>
  ${
    versions.length > 2
      ? `<details><summary>${t("Earlier versions", "Versiones anteriores")}</summary>${versions
          .slice(0, -2)
          .map((v) => versionHtml(v, `${t("Version", "Versión")} ${v.attempt}`))
          .join("")}</details>`
      : ""
  }
  <section class="ac-panel"><h3>${t("Write back", "Responder")}</h3><form data-form="feedback" class="ac-form"><label class="ac-field"><span>${t("What works, and one thing to try next", "Qué funciona y una cosa para intentar")}</span><textarea name="body" rows="4" maxlength="3000"></textarea></label>
    <fieldset class="ac-set ac-rate"><legend>${t("Ratings (optional)", "Calificaciones (opcional)")}</legend>${Object.entries(
      RUBRIC,
    )
      .map(
        ([id, name]) =>
          `<label class="ac-field"><span>${name()}</span><select name="${id}">${RATINGS()
            .map(([v, l]) => `<option value="${v}">${l}</option>`)
            .join("")}</select></label>`,
      )
      .join("")}</fieldset>
    <div class="ac-actions"><button class="btn" type="submit" name="decision" value="reviewed">${t("Mark as read and send", "Marcar como leído y enviar")}</button>${assignment.allowResubmit ? `<button class="btn secondary" type="submit" name="decision" value="revise">${t("Ask for a better version", "Pedir una versión mejor")}</button>` : ""}<button type="button" class="btn ghost" data-act="exportWork">${t("Download this work", "Descargar este trabajo")}</button></div></form></section>`;
}

/* ---------- reports ---------- */
const DOMAINS = ["listening", "speaking", "reading", "writing"];
export function reportView() {
  const { evidence, weeks } = s.report;
  const { students } = s.detail;
  const list = s.assignments.assignments;
  const of = (id, d) => evidence.find((e) => e.learnerId === id && e.domain === d);
  const active = students.filter((p) => p.status !== "archived");
  const rate = list.map((a) => ({
    a,
    done: countDone(a),
    all: a.students.length,
    revised: a.students.filter((p) => p.attempt > 1).length,
  }));
  const most = Math.max(1, ...weeks.map((w) => w.activities));
  const weekRows = Array.from({ length: 6 }, (_, i) => ({
    i,
    ...(weeks.find((w) => w.weeksAgo === i) ?? { activities: 0, students: 0 }),
  }));
  const groups = DOMAINS.map((d) => ({
    d,
    who: active.filter(
      (p) => evidence.some((e) => e.learnerId === p.id) && !(of(p.id, d)?.finished > 0),
    ),
  })).filter((g) => g.who.length);
  return `<h2 id="view-title" tabindex="-1">${t("Reports", "Informes")}</h2><p class="muted">${t("Counts of saved work only. These are not WIDA scores, and nothing here predicts one.", "Solo cuentan el trabajo guardado. No son puntajes WIDA y nada aquí predice uno.")}</p>
  <section><h3>${t("Finished activities by skill", "Actividades terminadas por destreza")}</h3><table class="ac-table"><thead><tr><th scope="col">${t("Student", "Estudiante")}</th>${DOMAINS.map((d) => `<th scope="col">${DOMAIN[d]()}</th>`).join("")}<th scope="col">${t("Tries", "Intentos")}</th></tr></thead><tbody>${active.map((p) => `<tr><th scope="row"><button type="button" class="ac-link" data-act="profile" data-id="${esc(p.id)}">${esc(p.alias)}</button></th>${DOMAINS.map((d) => `<td data-label="${DOMAIN[d]()}">${of(p.id, d)?.finished ?? 0}</td>`).join("")}<td data-label="${t("Tries", "Intentos")}">${evidence.filter((e) => e.learnerId === p.id).reduce((n, e) => n + e.attempts, 0)}</td></tr>`).join("")}</tbody></table></section>
  <section><h3>${t("Assignments", "Actividades")}</h3>${rate.length ? `<table class="ac-table"><thead><tr><th scope="col">${t("Activity", "Actividad")}</th><th scope="col">${t("Done", "Hechas")}</th><th scope="col">${t("Turned in a better version", "Entregaron una versión mejor")}</th></tr></thead><tbody>${rate.map((r) => `<tr><th scope="row">${esc(r.a.title)}</th><td data-label="${t("Done", "Hechas")}">${r.done} ${t("of", "de")} ${r.all}</td><td data-label="${t("Better version", "Versión mejor")}">${r.revised}</td></tr>`).join("")}</tbody></table>` : `<p>${t("Nothing assigned yet.", "Todavía no hay actividades asignadas.")}</p>`}</section>
  <section><h3>${t("Activity by week", "Actividad por semana")}</h3><dl class="ac-skills">${weekRows.map((w) => `<div><dt>${w.i === 0 ? t("Last 7 days", "Últimos 7 días") : t(`${w.i} ${w.i === 1 ? "week" : "weeks"} before`, `${w.i} ${w.i === 1 ? "semana" : "semanas"} antes`)}</dt><dd><span class="ac-bar" data-size="${Math.round((w.activities / most) * 10)}" aria-hidden="true"></span>${w.activities} (${w.students} ${t("students", "estudiantes")})</dd></div>`).join("")}</dl><p class="muted">${t("Each activity counts in the week it was last worked on.", "Cada actividad cuenta en la semana en que se trabajó por última vez.")}</p></section>
  <section class="ac-panel"><h3>${t("Group ideas", "Ideas para grupos")}</h3>${groups.length ? `<ul>${groups.map((g) => `<li><strong>${t("No finished", "Sin actividades terminadas de")} ${DOMAIN[g.d]().toLowerCase()} ${t("activity yet", "todavía")}:</strong> ${esc(g.who.map((p) => p.alias).join(", "))}</li>`).join("")}</ul>` : `<p>${t("Ideas show here once students finish some activities.", "Las ideas aparecen aquí cuando los estudiantes terminan actividades.")}</p>`}<p class="muted">${t("From the counts above. You know your students; change them as you like.", "A partir de los datos de arriba. Usted conoce a sus estudiantes; cámbielas como quiera.")}</p></section>
  <p><a href="/access-teacher/predictive/">${t("Official ACCESS results live in the WIDA Data Studio, apart from this page.", "Los resultados oficiales de ACCESS están en el Estudio de datos WIDA, aparte de esta página.")}</a></p>`;
}

export const actions = {
  assignNew: () => startAssign(),
  assignStop: () => {
    s.picker = null;
    draw("#view-title");
  },
  choose: (d) => {
    s.picker.activity = catalog.find((x) => x.id === d.id);
    draw("#pick-title");
  },
  find: (_, input) => {
    s.picker.q = input.value;
    document.querySelector("[data-results]").innerHTML = resultsHtml();
  },
  findDomain: (_, input) => {
    s.picker.domain = input.value;
    document.querySelector("[data-results]").innerHTML = resultsHtml();
  },
  findBand: (_, input) => {
    s.picker.band = input.value;
    document.querySelector("[data-results]").innerHTML = resultsHtml();
  },
  copyLink: async (d) => {
    const link = `${location.origin}/connect/learning/#task=${d.id}`;
    try {
      await navigator.clipboard.writeText(link);
      say(
        t(
          "Link copied. Students sign in, then it opens.",
          "Enlace copiado. Los estudiantes inician sesión y se abre.",
        ),
      );
    } catch {
      say(link);
    }
  },
  close: (d) =>
    ask(
      d.id,
      t(
        "Close this assignment? It leaves the students’ lists. Work already turned in stays in their records.",
        "¿Cerrar esta actividad? Sale de las listas de los estudiantes. Los trabajos entregados siguen en sus registros.",
      ),
      () =>
        change("teach/assignment", { assignmentId: d.id, archive: true }, t("Closed.", "Cerrada.")),
      t("Close it", "Cerrar"),
    ),
  showAll: async (_, input) => {
    s.filter.all = input.checked;
    await go("review", { focus: false });
  },
  openWork: async (d) => {
    const result = await api(
      `teach/submission?${new URLSearchParams({ classroomId: s.classId, submissionId: d.id })}`,
    );
    if (!result.ok) return problem(result.error);
    await go("submission", { open: result });
  },
  exportWork: () => download("student-work.json", JSON.stringify(s.open, null, 2)),
};
export const forms = {
  assign: async (body, form) => {
    const data = new FormData(form);
    const some = body.who === "some";
    const learnerIds = some ? data.getAll("student") : [];
    const groupIds = some ? data.getAll("group") : [];
    if (some && !learnerIds.length && !groupIds.length) return problem("invalid-group");
    const { activity } = s.picker;
    const common = {
      activityId: activity.id,
      title: activity.title,
      instructions: body.instructions,
      support: body.support,
      dueAt: body.due ? new Date(`${body.due}T23:59:00`).getTime() : null,
      needsSubmission: body.needsSubmission === "on",
      allowResubmit: body.allowResubmit === "on",
    };
    const also = data.getAll("also");
    // A choice of students belongs to one class, so other classes are a second request.
    const first = await api("teach/assign", {
      ...common,
      classroomIds: some ? [s.classId] : [s.classId, ...also],
      learnerIds,
      groupIds,
    });
    const second =
      first.ok && some && also.length
        ? await api("teach/assign", { ...common, classroomIds: also })
        : first;
    if (!second.ok) return problem(second.error);
    await go("assignments", { picker: null });
    say(
      t(
        "Assigned. Students see it on My Learning.",
        "Asignado. Los estudiantes lo ven en Mi aprendizaje.",
      ),
    );
  },
  feedback: async (body, form) => {
    const rubric = Object.fromEntries(
      Object.keys(RUBRIC)
        .filter((id) => body[id])
        .map((id) => [id, Number(body[id])]),
    );
    const submissionId = s.open.versions.at(-1).id;
    const result = await api("teach/feedback", {
      classroomId: s.classId,
      submissionId,
      body: body.body,
      rubric,
      decision: form.dataset.decision ?? "reviewed",
    });
    if (!result.ok) return problem(result.error);
    await go("review");
    say(t("Sent to the student.", "Enviado al estudiante."));
  },
};
// FormData leaves out which button was pressed, so it is kept on the form.
document.addEventListener("click", (event) => {
  const button = event.target.closest('button[name="decision"]');
  if (button) button.form.dataset.decision = button.value;
});
