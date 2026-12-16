// /connect/classroom/: a teacher's classes. This file holds the page, the overview and the class settings; students are in
// classroom-students.js, and assignments, reading work and reports are in classroom-work.js.
import { announce, clearStudentWork, writeMark } from "../device.js";
import {
  profileView,
  actions as studentActions,
  forms as studentForms,
  studentsView,
} from "./classroom-students.js";
import {
  assignmentsView,
  reportView,
  reviewView,
  startAssign,
  submissionView,
  actions as workActions,
  forms as workForms,
} from "./classroom-work.js";
import {
  $,
  api,
  BANDS,
  cardsHtml,
  choose,
  className,
  day,
  esc,
  field,
  focusOn,
  message,
  onLanguage,
  problem,
  readMark,
  say,
  sending,
  t,
  wireCards,
} from "./kit.js";

const app = $("#acct");
/** Everything the views read. `go` and `refresh` are the only ways the page changes. */
export const s = {
  me: null,
  home: null,
  classId: "",
  tab: "overview",
  detail: null,
  assignments: null,
  review: null,
  report: null,
  cards: null,
  confirm: null,
  filter: {},
  open: null,
  picker: null,
};

const VIEWS = {
  overview: overviewView,
  students: studentsView,
  assignments: assignmentsView,
  review: reviewView,
  report: reportView,
  settings: settingsView,
  profile: profileView,
  submission: submissionView,
};
const NEEDS = {
  overview: ["detail", "assignments", "review"],
  students: ["detail"],
  assignments: ["detail", "assignments"],
  review: ["review"],
  report: ["detail", "report", "assignments"],
  settings: ["detail"],
  profile: ["detail"],
  submission: [],
};
const PATH = {
  detail: "teach/class",
  assignments: "teach/assignments",
  review: "teach/review",
  report: "teach/report",
};
const TABS = () => [
  ["overview", t("Overview", "Resumen")],
  ["students", t("Students", "Estudiantes")],
  ["assignments", t("Assignments", "Actividades")],
  ["review", t("Student work", "Trabajos")],
  ["report", t("Reports", "Informes")],
  ["settings", t("Class settings", "Ajustes de la clase")],
];

/* ---------- moving around ---------- */
export async function refresh(...parts) {
  const id = s.classId;
  const wanted = parts.length ? parts : NEEDS[s.tab];
  const results = await Promise.all(
    wanted.map((part) =>
      api(`${PATH[part]}?id=${id}${part === "review" && s.filter.all ? "&all=1" : ""}`),
    ),
  );
  if (id !== s.classId) return false;
  const bad = results.find((r) => !r.ok);
  if (bad) {
    if (bad.status === 401) return location.reload();
    problem(bad.error);
    return false;
  }
  wanted.forEach((part, i) => {
    s[part] = results[i];
  });
  return true;
}
export async function go(tab, { focus = true, ...rest } = {}) {
  Object.assign(s, { tab, confirm: null }, rest);
  if (s.classId && !(await refresh())) return;
  draw(focus ? "#view-title" : "");
}
export async function reloadHome() {
  const result = await api("teach/home");
  if (!result.ok) {
    problem(result.error);
    return false;
  }
  s.home = result;
  return true;
}
export const ask = (id, text, action, label) => {
  s.confirm = { id, text, action, label };
  draw("[data-act=confirmNo]");
};
export const confirmHtml = (id) =>
  s.confirm?.id === id
    ? `<div class="ac-note" role="group" aria-label="${t("Confirm", "Confirmar")}"><p>${s.confirm.text}</p><div class="ac-actions"><button type="button" class="btn small" data-act="confirmYes">${s.confirm.label}</button><button type="button" class="btn small secondary" data-act="confirmNo">${t("Cancel", "Cancelar")}</button></div></div>`
    : "";
/** Run one change, then show the result. */
export async function change(
  path,
  body,
  words,
  { parts, focus = "#view-title", home = false } = {},
) {
  const result = await api(path, { classroomId: s.classId, ...body });
  if (!result.ok) {
    problem(result.error);
    return null;
  }
  if (result.cards) s.cards = [...(s.cards ?? []), ...result.cards];
  s.confirm = null;
  if (home) await reloadHome();
  if (s.classId) await refresh(...(parts ?? []));
  draw(result.cards ? "#cards-title" : focus);
  say(words);
  return result;
}

/* ---------- before there is a class ---------- */
function signedOutView() {
  return `<section class="ac-panel ac-panel-main"><h2>${t("Teacher sign in", "Acceso de maestros")}</h2>
    ${s.features?.teacher ? `<p>${t("Use your Google account. It is free.", "Use su cuenta de Google. Es gratis.")}</p><a class="btn" href="/api/connect/auth/start?role=teacher&return=classroom">${t("Sign in with Google", "Iniciar sesión con Google")}</a>` : `<p>${t("Teacher sign-in is not available right now.", "El acceso de maestros no está disponible en este momento.")}</p>`}
    <p class="muted">${t("You do not need to sign in to use the Teacher Hub, plans or printables.", "No necesita iniciar sesión para usar el Centro docente, los planes o los materiales para imprimir.")} <a href="/access-teacher/">${t("Teacher Hub", "Centro docente")}</a></p></section>`;
}
function accessView() {
  const { status } = s.home.access;
  const text = {
    requested: t(
      "We have your request. The site owner will open classes for you after checking it.",
      "Recibimos su solicitud. El responsable del sitio le abrirá las clases después de revisarla.",
    ),
    suspended: t(
      "Classes are turned off for this account. Contact the site owner.",
      "Las clases están desactivadas para esta cuenta. Comuníquese con el responsable del sitio.",
    ),
    paused: message("real-students-off"),
  }[status];
  return `<section class="ac-panel ac-panel-main"><h2>${t("Classes for your students", "Clases para sus estudiantes")}</h2>
    <p>${text ?? t("Classes hold student accounts, so the site owner approves each teacher first. Say who you are:", "Las clases guardan cuentas de estudiantes, así que el responsable del sitio aprueba primero a cada maestro. Diga quién es:")}</p>
    ${status === "none" || status === "requested" ? `<form data-form="request" class="ac-form">${field(t("Your name and school", "Su nombre y escuela"), "label", { value: s.home.access.label, attrs: 'required maxlength="60"' })}<button class="btn" type="submit">${status === "requested" ? t("Update my request", "Actualizar mi solicitud") : t("Ask for classes", "Pedir clases")}</button></form>` : ""}
    <p><a href="/strategies/account/">${t("My plans, account and teams", "Mis planes, cuenta y equipos")}</a></p></section>`;
}
const classForm = (c = {}) =>
  `${field(t("Class name", "Nombre de la clase"), "name", { value: c.name, hint: t("For example, ESOL Reading", "Por ejemplo, Lectura ESOL"), attrs: 'required maxlength="64" autocomplete="off"' })}
  ${field(t("Section (optional)", "Sección (opcional)"), "section", { value: c.section, hint: t("For example, 601", "Por ejemplo, 601"), attrs: 'maxlength="20" autocomplete="off"' })}
  ${choose(t("Grades", "Grados"), "gradeBand", BANDS(), c.gradeBand ?? "6-8")}`;
const newClass = () =>
  `<form data-form="class" class="ac-form">${classForm()}<button class="btn" type="submit">${t("Create class", "Crear clase")}</button></form>`;

/* ---------- overview ---------- */
function overviewView() {
  const { students, requests } = s.detail;
  const list = s.assignments.assignments;
  const now = Date.now();
  const due = list.filter((a) => a.dueAt && a.dueAt < now);
  const late = new Map();
  for (const a of due)
    for (const p of a.students)
      if (!p.submissionId && !(p.completedAt && !a.needsSubmission))
        late.set(p.learnerId, (late.get(p.learnerId) ?? 0) + 1);
  const active = students.filter((p) => p.status === "active");
  const check = active
    .map((p) => {
      const why = [];
      if (late.get(p.id))
        why.push(t(`${late.get(p.id)} past due`, `${late.get(p.id)} con fecha vencida`));
      if (!p.lastActiveAt) why.push(t("has not signed in yet", "aún no ha entrado"));
      else if (now - p.lastActiveAt > 14 * 86_400_000)
        why.push(t(`last here ${day(p.lastActiveAt)}`, `última vez: ${day(p.lastActiveAt)}`));
      return { ...p, why };
    })
    .filter((p) => p.why.length);
  if (!students.length)
    return `<h2 id="view-title" tabindex="-1">${t("Start your class", "Empiece su clase")}</h2><ol class="ac-steps"><li>${t("Add students. Each one gets a login name and a PIN.", "Agregue estudiantes. Cada uno recibe un nombre de acceso y un PIN.")}</li><li>${t("Print the cards and hand them out.", "Imprima las tarjetas y repártalas.")}</li><li>${t("Assign something from any activity page.", "Asigne algo desde cualquier página de actividad.")}</li></ol><button type="button" class="btn" data-tab="students">${t("Add students", "Agregar estudiantes")}</button>`;
  return `<h2 id="view-title" tabindex="-1" class="visually-hidden">${t("Overview", "Resumen")}</h2>
  <div class="ac-quick"><button type="button" class="ac-quick-main" data-tab="review"><strong>${s.review.submissions.filter((x) => x.status === "submitted").length}</strong> ${t("to read", "por leer")}</button>
    <button type="button" data-act="assignNew">${t("Assign an activity", "Asignar una actividad")}</button><button type="button" data-tab="students">${t("Add or find students", "Agregar o buscar estudiantes")}</button></div>
  ${requests.length ? `<section aria-labelledby="rq"><h3 id="rq">${t("Asking to join", "Piden unirse")}</h3>${requestsHtml()}</section>` : ""}
  <div class="ac-split"><section aria-labelledby="ov-a"><h3 id="ov-a">${t("Assignments", "Actividades")}</h3>${
    list.length
      ? `<ul class="ac-rows">${list
          .slice(0, 6)
          .map(
            (a) =>
              `<li class="ac-row"><div><strong>${esc(a.title)}</strong><span class="ac-meta">${countDone(a)} ${t("of", "de")} ${a.students.length} ${a.needsSubmission ? t("turned in", "entregaron") : t("finished", "terminaron")}${a.dueAt ? ` · ${t("due", "entrega")} ${day(a.dueAt)}` : ""}</span></div></li>`,
          )
          .join("")}</ul>`
      : `<p>${t("Nothing assigned yet.", "Todavía no hay actividades asignadas.")}</p>`
  }</section>
  <section aria-labelledby="ov-c"><h3 id="ov-c">${t("Check in with", "Hable con")}</h3>${
    check.length
      ? `<ul class="ac-rows">${check
          .slice(0, 8)
          .map(
            (p) =>
              `<li class="ac-row"><div><button type="button" class="ac-link" data-act="profile" data-id="${esc(p.id)}">${esc(p.alias)}</button><span class="ac-meta">${esc(p.why.join(" · "))}</span></div></li>`,
          )
          .join("")}</ul>`
      : `<p>${t("Everyone has been here in the last two weeks and nothing is past due.", "Todos entraron en las últimas dos semanas y no hay nada vencido.")}</p>`
  }</section></div>`;
}
export const countDone = (a) =>
  a.students.filter((p) => (a.needsSubmission ? p.submissionId : p.completedAt)).length;
export const requestsHtml = () =>
  `<ul class="ac-rows">${s.detail.requests.map((r) => `<li class="ac-row"><div><strong>${esc(r.alias)}</strong><span class="ac-meta">${r.hasAccount ? t("already has an account", "ya tiene cuenta") : t("new account", "cuenta nueva")} · ${day(r.createdAt)}</span></div><div class="ac-actions"><button type="button" class="btn small" data-act="accept" data-id="${esc(r.id)}" aria-label="${esc(`${t("Accept", "Aceptar")} ${r.alias}`)}">${t("Accept", "Aceptar")}</button><button type="button" class="btn small secondary" data-act="decline" data-id="${esc(r.id)}" aria-label="${esc(`${t("Decline", "Rechazar")} ${r.alias}`)}">${t("Decline", "Rechazar")}</button></div></li>`).join("")}</ul>`;

/* ---------- class settings ---------- */
function settingsView() {
  const { classroom: c, joinCode, coTeachers, madeUp } = s.detail;
  return `<h2 id="view-title" tabindex="-1">${t("Class settings", "Ajustes de la clase")}</h2>
  ${c.isOwner ? `<section class="ac-panel"><h3>${t("Name and grades", "Nombre y grados")}</h3><form data-form="rename" class="ac-form">${classForm(c)}<button class="btn" type="submit">${t("Save", "Guardar")}</button></form></section>` : ""}
  <section class="ac-panel"><h3>${t("Class code", "Código de clase")}</h3>${
    madeUp
      ? `<p>${message("made-up-only")}</p>`
      : `<p>${t("Students type this code to ask to join. You say yes to each one.", "Los estudiantes escriben este código para pedir unirse. Usted acepta a cada uno.")}</p>${s.code ? `<p class="ac-code ac-code-big">${esc(s.code.code)}</p><p class="muted">${t("Works until", "Sirve hasta")} ${day(s.code.expiresAt)}. ${t("Copy it now; it is shown once.", "Cópielo ahora; se muestra una vez.")}</p>` : joinCode ? `<p>${t("A code is on until", "Hay un código activo hasta")} ${day(joinCode.expiresAt)}. ${joinCode.remaining} ${t("places left.", "lugares disponibles.")}</p>` : `<p>${t("No code is on.", "No hay un código activo.")}</p>`}
      <form data-form="code" class="ac-form">${field(t("How many students?", "¿Cuántos estudiantes?"), "seats", { type: "number", value: "30", attrs: 'min="1" max="60" required' })}<div class="ac-actions"><button class="btn" type="submit">${joinCode ? t("Make a new code", "Crear un código nuevo") : t("Make a code", "Crear un código")}</button>${joinCode ? `<button type="button" class="btn secondary" data-act="codeOff">${t("Turn the code off", "Desactivar el código")}</button>` : ""}</div></form>`
  }</section>
  ${
    c.isOwner
      ? `<section class="ac-panel"><h3>${t("Co-teachers", "Maestros colaboradores")}</h3>${coTeachers.length ? `<ul class="ac-rows">${coTeachers.map((x) => `<li class="ac-row"><strong>${esc(x.label)}</strong><button type="button" class="btn small secondary" data-act="coRemove" data-id="${esc(x.id)}">${t("Remove", "Quitar")}</button></li>`).join("")}</ul>` : ""}
    <form data-form="co" class="ac-form">${field(t("Their teacher code", "Su código de maestro"), "shareCode", { hint: t("They find it at the bottom of their own class settings.", "Lo encuentran al final de los ajustes de su propia clase."), attrs: 'required maxlength="20" autocomplete="off"' })}<button class="btn secondary" type="submit">${t("Add co-teacher", "Agregar maestro")}</button></form></section>
  <section class="ac-panel"><h3>${t("Close this class", "Cerrar esta clase")}</h3><p>${t("Archive keeps everything but students cannot open the class. You can bring it back.", "Archivar conserva todo, pero los estudiantes no pueden abrir la clase. Puede recuperarla.")}</p>${confirmHtml("archive")}<div class="ac-actions"><button type="button" class="btn secondary" data-act="archive">${t("Archive class", "Archivar clase")}</button></div>
    <details><summary>${t("Delete the class and its student accounts", "Eliminar la clase y sus cuentas de estudiantes")}</summary><p>${t("This deletes every account made in this class and all of its work. It cannot be undone.", "Esto elimina cada cuenta creada en esta clase y todo su trabajo. No se puede deshacer.")}</p><form data-form="delete" class="ac-form">${field(`${t("Type the class name to confirm:", "Escriba el nombre de la clase para confirmar:")} ${esc(c.name)}`, "confirm", { attrs: 'required autocomplete="off"' })}<button class="btn" type="submit">${t("Delete for good", "Eliminar para siempre")}</button></form></details></section>`
      : ""
  }
  <section class="ac-panel"><h3>${t("My teacher code", "Mi código de maestro")}</h3><p>${t("Give this to a colleague at your school who wants to add you to a class.", "Déselo a un colega de su escuela que quiera agregarle a una clase.")}</p><p class="ac-code">${esc(s.home.access.shareCode)}</p></section>`;
}

/* ---------- drawing ---------- */
export function draw(focus = "") {
  if (!s.me) {
    app.innerHTML = signedOutView();
    return;
  }
  if (s.home.access.status !== "approved") {
    app.innerHTML = accessView();
    return;
  }
  const live = s.home.classes.filter((c) => !c.archivedAt);
  const old = s.home.classes.filter((c) => c.archivedAt);
  const oldHtml = old.length
    ? `<details class="ac-old"><summary>${t("Archived classes", "Clases archivadas")} (${old.length})</summary><ul class="ac-rows">${old.map((c) => `<li class="ac-row"><strong>${esc(className(c))}</strong>${c.isOwner ? `<button type="button" class="btn small secondary" data-act="restore" data-id="${esc(c.id)}">${t("Bring back", "Recuperar")}</button>` : ""}</li>`).join("")}</ul></details>`
    : "";
  const demo = s.home.access.madeUp
    ? `<p class="ac-note">${t("Made-up students only. Real student accounts are turned off until the school agreement is on file. Do not type real names or real student work.", "Solo estudiantes ficticios. Las cuentas de estudiantes reales están desactivadas hasta tener el acuerdo con la escuela. No escriba nombres ni trabajos de estudiantes reales.")}</p>`
    : "";
  if (!s.classId) {
    app.innerHTML = `${demo}<section class="ac-panel ac-panel-main"><h2 id="view-title" tabindex="-1">${t("Make your first class", "Cree su primera clase")}</h2>${newClass()}</section>${oldHtml}`;
    if (focus) focusOn($(focus, app));
    return;
  }
  const current = { profile: "students", submission: "review" }[s.tab] ?? s.tab;
  app.innerHTML = `${demo}<div class="ac-classbar">${choose(
    t("Class", "Clase"),
    "classPick",
    live.map((c) => [c.id, className(c)]),
    s.classId,
  )}<details><summary>${t("New class", "Clase nueva")}</summary>${newClass()}</details>${oldHtml}</div>
  <nav class="ac-tabs" aria-label="${t("Class", "Clase")}">${TABS()
    .map(
      ([id, name]) =>
        `<button type="button" data-tab="${id}"${current === id ? ' aria-current="page"' : ""}>${name}</button>`,
    )
    .join("")}</nav>
  ${s.cards ? cardsHtml(s.cards) : ""}<div class="ac-view">${VIEWS[s.tab]()}</div>`;
  for (const bar of app.querySelectorAll("[data-size]"))
    bar.style.setProperty("--size", bar.dataset.size);
  void wireCards(app, () => {
    s.cards = null;
    draw("#view-title");
  });
  if (focus) focusOn($(focus, app));
}

const actions = {
  accept: (d) =>
    change(
      "teach/requests",
      { requestId: d.id, accept: true },
      t("Added to the class.", "Agregado a la clase."),
    ),
  decline: (d) =>
    change(
      "teach/requests",
      { requestId: d.id, accept: false },
      t("Request removed.", "Solicitud eliminada."),
    ),
  codeOff: () => {
    s.code = null;
    return change(
      "teach/code",
      { off: true },
      t("The code is off.", "El código está desactivado."),
    );
  },
  coRemove: (d) => change("teach/co-teacher", { remove: d.id }, t("Removed.", "Quitado.")),
  archive: () =>
    ask(
      "archive",
      t("Archive this class?", "¿Archivar esta clase?"),
      async () => {
        const result = await api("teach/class", { classroomId: s.classId, archived: true });
        if (!result.ok) return problem(result.error);
        s.classId = "";
        await openFirst(t("Class archived.", "Clase archivada."));
      },
      t("Archive", "Archivar"),
    ),
  restore: async (d) => {
    const result = await api("teach/class", { classroomId: d.id, archived: false });
    if (!result.ok) return problem(result.error);
    s.classId = d.id;
    await openFirst(t("Class is back.", "Clase recuperada."));
  },
  confirmYes: () => s.confirm.action(),
  confirmNo: () => {
    s.confirm = null;
    draw("#view-title");
  },
  ...studentActions,
  ...workActions,
};
const forms = {
  request: async (body) => {
    const result = await api("teach/request", body);
    if (!result.ok) return problem(result.error);
    await reloadHome();
    draw();
    say(t("Sent.", "Enviado."));
  },
  class: async (body) => {
    const result = await api("teach/classes", body);
    if (!result.ok) return problem(result.error);
    s.classId = result.classroom.id;
    s.tab = "overview";
    await openFirst(t("Class created.", "Clase creada."));
  },
  rename: (body) => change("teach/class", body, t("Saved.", "Guardado."), { home: true }),
  code: async (body) => {
    const result = await api("teach/code", { classroomId: s.classId, seats: Number(body.seats) });
    if (!result.ok) return problem(result.error);
    s.code = result;
    await refresh();
    draw("#view-title");
    say(t("New class code is ready.", "El nuevo código de clase está listo."));
  },
  co: (body) => change("teach/co-teacher", body, t("Co-teacher added.", "Maestro agregado.")),
  delete: async (body) => {
    const result = await api("teach/class", {
      classroomId: s.classId,
      remove: true,
      confirm: body.confirm,
    });
    if (!result.ok) return problem(result.error);
    s.classId = "";
    await openFirst(t("Class deleted.", "Clase eliminada."));
  },
  ...studentForms,
  ...workForms,
};

async function openFirst(words) {
  if (!(await reloadHome())) return;
  const live = s.home.classes.filter((c) => !c.archivedAt);
  s.code = null;
  if (!live.some((c) => c.id === s.classId)) s.classId = live[0]?.id ?? "";
  await go(
    s.classId
      ? s.tab in NEEDS && !["profile", "submission"].includes(s.tab)
        ? s.tab
        : "overview"
      : "overview",
  );
  if (!s.classId) draw("#view-title");
  if (words) say(words);
}

app.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.tab) {
    say("");
    void go(button.dataset.tab);
  } else if (actions[button.dataset.act]) void actions[button.dataset.act](button.dataset, button);
});
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const run = forms[form.dataset.form];
  if (run) void sending(form, () => run(Object.fromEntries(new FormData(form)), form));
});
app.addEventListener("change", (event) => {
  if (event.target.name === "classPick") {
    s.classId = event.target.value;
    s.cards = s.code = null;
    void go(s.tab === "profile" || s.tab === "submission" ? "overview" : s.tab, { focus: false });
  } else void actions[event.target.dataset.change]?.(event.target.dataset, event.target);
});
app.addEventListener("input", (event) =>
  actions[event.target.dataset.input]?.(event.target.dataset, event.target),
);

async function start() {
  const [config, account] = await Promise.all([api("config"), api("account")]);
  s.features = config.features ?? {};
  if (!account.ok || account.role !== "teacher") {
    draw();
    if (new URLSearchParams(location.search).get("auth") === "failed")
      $("[data-acct-error]").textContent = t(
        "Sign-in did not finish. Try again.",
        "No se completó el inicio de sesión. Inténtelo de nuevo.",
      );
    return;
  }
  s.me = account;
  const mark = readMark();
  if (mark?.role !== "teacher") {
    if (mark) await clearStudentWork();
    writeMark({ role: "teacher", id: account.id });
    announce("signed-in");
    document.dispatchEvent(new CustomEvent("tlp:account"));
  }
  if (account.owner) $("[data-acct-owner]").hidden = false;
  const assigning = /^#assign=(.+)$/.exec(location.hash)?.[1];
  await openFirst();
  if (assigning && s.classId) await startAssign(decodeURIComponent(assigning));
  onLanguage(() => draw());
}
void start();
