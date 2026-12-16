import { escapeHtml as esc } from "./lib.js";

const app = document.querySelector("#connect-app");
const status = document.querySelector("#connect-status");
const alert = document.querySelector("#connect-error");
const guest = document.querySelector("#connect-guest");
const ACTIVITY = {
  id: "grades-6-8-mission-community-garden",
  href: "/practice/grades-6-8/missions/community-garden/",
};
const SESSION_EVENT = "lp-connect-session-clear";
const SIGNOUT_PENDING = "lp-connect-signout-pending";
const gradeBands = ["K-2", "3-5", "6-8", "9-12", "adult"];
const grades = (band) => band === "adult" ? localized("Adult learners", "Estudiantes adultos") :
  localized(`Grades ${band.replace("-", "–")}`, `Grados ${band.replace("-", "–")}`);
const localized = (en, es) => document.documentElement.lang === "es" ? es : en;
const missionTitle = () => localized("Community Garden Language Mission", "Misión de lenguaje del huerto comunitario");
const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("tlp-connect-session") : null;

const initialUrl = new URL(location.href);
const fragments = new URLSearchParams(initialUrl.hash.slice(1));
let incoming = ["student", "family", "classroom"].map((kind) => ({ kind, code: fragments.get(kind) }))
  .find(({ code }) => /^[A-Za-z0-9_-]{10,80}$/.test(code ?? ""));
const authFailed = initialUrl.searchParams.get("auth") === "failed";
if (["student", "family", "classroom"].some((kind) => fragments.has(kind)) || authFailed) {
  initialUrl.hash = "";
  initialUrl.searchParams.delete("auth");
  history.replaceState(null, "", `${initialUrl.pathname}${initialUrl.search}`);
}

let features = {};
let me = {};
let selection = {};
let detail = null;
let pass = null;
let locked = false;
let prompt = null;
let generation = 0;
let scope = new AbortController();
let announcement = null;
let currentError = null;
let suspended = false;

function nextScope() {
  scope.abort();
  scope = new AbortController();
  generation++;
  return generation;
}

async function api(path, body) {
  const response = await fetch(`/api/connect/${path}`, {
    credentials: "same-origin",
    cache: "no-store",
    signal: scope.signal,
    ...(body === undefined ? {} : {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "unavailable");
  return result;
}

function errorMessage(error) {
  switch (error.message) {
    case "auth-failed": return localized("Sign-in did not finish. Try again with your invited Google account.", "No se completó el inicio de sesión. Inténtalo de nuevo con la cuenta de Google que recibió la invitación.");
    case "invalid-code": return localized("This code could not be used. Check it or ask your teacher for a new one.", "No se pudo usar este código. Revísalo o pide uno nuevo a tu docente.");
    case "invalid-alias": return localized("Use a nickname with one word. Leave out names and contact details.", "Usa un apodo de una sola palabra. Evita nombres y datos de contacto.");
    case "invalid-limit": return localized("Enter a number from 1 to 100.", "Escribe un número del 1 al 100.");
    case "invalid-assignment": return localized("Choose a valid due date within the next year.", "Elige una fecha de entrega válida dentro del próximo año.");
    case "recovery-unavailable": return localized("Ask the teacher who created this learner’s account for a new access card.", "Pide una nueva tarjeta de acceso al docente que creó la cuenta.");
    case "try-later": return localized("Too many tries. Wait a few minutes and try again.", "Hubo demasiados intentos. Espera unos minutos e inténtalo de nuevo.");
    case "unauthorized": return localized("Sign in again to continue.", "Vuelve a iniciar sesión para continuar.");
    default: return localized("Connect could not finish that request. Check your connection and try again.", "Conexión no pudo completar la solicitud. Revisa tu conexión e inténtalo de nuevo.");
  }
}

const field = (label, name, attrs = "", value = "") =>
  `<label>${label}<input name="${name}" ${attrs || 'type="text"'} value="${esc(value)}"></label>`;
const button = (label, options = {}) => {
  const { action, primary = false, data = "" } = options;
  return `<button class="btn${primary ? " btn-primary" : " secondary"}" type="${action ? "button" : "submit"}" ${action ? `data-action="${action}"` : ""} ${data}>${label}</button>`;
};
const link = (label, href, primary = false) =>
  `<a class="btn${primary ? " btn-primary" : " secondary"}" href="${esc(href)}">${label}</a>`;
const form = (action, fields, label, extra = "") =>
  `<form class="connect-form" data-form="${action}" ${extra}>${fields}${button(label, { primary: true })}</form>`;
const panel = (title, content, level = 3) =>
  `<section class="connect-panel"><h${level}>${title}</h${level}>${content}</section>`;
const menu = (label, name, options, selected) =>
  `<label class="connect-picker">${label}<select name="${name}">${options.map(([value, label]) =>
    `<option value="${esc(value)}"${value === selected ? " selected" : ""}>${esc(label)}</option>`).join("")}</select></label>`;
const rowList = (items) => `<ul class="connect-rows">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
const show = (message) => { status.textContent = message; };
function showError(error = null) {
  currentError = error;
  alert.textContent = error ? errorMessage(error) : "";
}

function codeField(kind) {
  return field(localized("Access code", "Código de acceso"), "code",
    'type="text" required maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" dir="ltr"',
    incoming?.kind === kind ? incoming.code : "");
}

/** Teacher sign-in without classrooms: the account page is where it is used. */
const accountOnly = () => features.teacher && !features.student && !features.family && !features.assignments;
const accountEntry = () => panel(localized("For teachers", "Para docentes"),
  `<p>${localized("Open your weeks on another computer and share them with your team. Sign-in is optional and free.", "Abra sus semanas en otra computadora y compártalas con su equipo. El acceso es opcional y gratis.")}</p>` +
  link(localized("My account and teams", "Mi cuenta y mis equipos"), "/strategies/account/"), 2);

function publicEntry() {
  if (accountOnly()) return `<div class="connect-cards">${accountEntry()}</div>`;
  const teacher = features.teacher ? panel(localized("Teacher sign in", "Acceso para docentes"),
    `<p>${localized("Create a class, assign practice, and make access cards.", "Crea una clase, asigna actividades y prepara tarjetas de acceso.")}</p>` +
    link(localized("Sign in with Google", "Iniciar sesión con Google"), "/api/connect/auth/start?role=teacher"), 2) : "";
  const student = features.student ? panel(localized("Student access", "Acceso para estudiantes"),
    `<p>${localized("Enter the personal code on your access card.", "Escribe el código personal de tu tarjeta de acceso.")}</p>` +
    form("auth/student", codeField("student"), localized("Open my learning", "Abrir mi espacio")), 2) : "";
  let familyHandoff = "";
  if (incoming?.kind === "family") {
    familyHandoff = `<p>${localized("Copy your invitation code before signing in. You’ll need it after you return.", "Copia el código de invitación antes de iniciar sesión. Lo necesitarás al volver.")}</p>
      <code class="connect-code" dir="ltr">${esc(incoming.code)}</code>
      ${button(localized("Copy invitation code", "Copiar código de invitación"), { action: "copy-incoming" })}`;
  }
  const family = features.family ? panel(localized("Family access", "Acceso para familias"),
    `<p>${localized("Sign in with the Google account named on your invitation.", "Inicia sesión con la cuenta de Google indicada en la invitación.")}</p>` +
    familyHandoff + link(localized("Sign in with Google", "Iniciar sesión con Google"), "/api/connect/auth/start?role=family"), 2) : "";
  if (!teacher && !student && !family) {
    return `<p class="muted">${localized("Classroom sign-in is currently unavailable. Public practice is open.", "El acceso a las clases no está disponible por el momento. Puedes usar las actividades públicas.")}</p>`;
  }
  const instructions = incoming?.kind === "classroom" ? `<p>${localized("Sign in with your personal card before joining this classroom.", "Inicia sesión con tu tarjeta personal antes de unirte a esta clase.")}</p>` : "";
  return instructions + `<div class="connect-cards">${teacher}${student}${family}</div>`;
}

function safeActivityLink(item, classroomId, learnerId) {
  if (item.activityId !== ACTIVITY.id) return null;
  if (!features.progress) return ACTIVITY.href;
  const params = new URLSearchParams({ classroom: classroomId });
  if (learnerId) params.set("learner", learnerId);
  return ACTIVITY.href + "?" + params;
}
function due(date) {
  return date ? localized("Due ", "Entrega: ") + new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: "medium" }).format(date) : "";
}
function progressStatus(record) {
  if (record?.summary?.completed) return localized("Completed", "Terminada");
  if (record?.summary?.started) {
    const { step, stepCount } = record.summary;
    return Number.isInteger(step) && Number.isInteger(stepCount)
      ? localized(`In progress · Step ${step} of ${stepCount}`, `En curso · Paso ${step} de ${stepCount}`)
      : localized("In progress", "En curso");
  }
  return localized("Not started", "Sin empezar");
}

function teacherProgress() {
  if (!features.progress || !detail?.learners.length) return "";
  const records = detail.activities ?? [];
  return panel(localized("Class progress", "Avance de la clase"),
    `<p>${localized("Activity status shows where learners stopped or finished.", "El estado indica dónde se detuvo cada estudiante o si terminó la actividad.")}</p>` +
    rowList(detail.learners.map(({ id, alias }) => `<strong>${esc(alias)}</strong><p>${progressStatus(records.find((r) => r.learnerId === id && r.activityId === ACTIVITY.id))}</p>`)));
}
function teacherAssignments() {
  if (!features.assignments) return "";
  const content = detail.assignments.length ? rowList(detail.assignments.map((item) =>
    `<strong>${esc(item.activityId === ACTIVITY.id ? missionTitle() : item.title)}</strong>
    <p>${esc(due(item.dueAt))}</p>${button(localized("Archive assignment", "Archivar actividad"), { action: "close-assignment", data: `data-assignment="${esc(item.id)}"` })}`)) : "";
  return panel(localized("Assignments", "Actividades asignadas"), content +
    form("assignments", `<p><strong>${missionTitle()}</strong></p>${field(localized("Due date (optional)", "Fecha de entrega (opcional)"), "dueAt", 'type="date"')}`,
      localized("Assign mission", "Asignar misión")));
}

function teacherLearner(profile) {
  const data = `data-learner="${esc(profile.id)}"`;
  const controls = [
    features.student && profile.canIssueDevice ? button(localized("Add another device", "Agregar otro dispositivo"), { action: "new-device", data }) : "",
    features.student && profile.canRecover ? button(localized("Replace access card", "Reemplazar tarjeta de acceso"), { action: "replace-student", data }) : "",
  ].filter(Boolean);
  const recovery = controls.length ? `<div class="connect-actions">${controls.join("")}</div>` : "";
  if (!features.family) return `<strong>${esc(profile.alias)}</strong>${recovery}`;
  const family = form("family-invitations", field(localized("Caregiver’s Google email", "Correo de Google del familiar"), "email",
    'type="email" required maxlength="254" autocomplete="off"'), localized("Make family invitation", "Crear invitación familiar"), data);
  const links = (profile.families ?? []).map((caregiver, index) =>
    `<span>${localized("Caregiver", "Familiar")} ${index + 1}</span>${button(localized("Remove access", "Quitar acceso"),
      { action: "remove-family", data: `${data} data-family="${esc(caregiver.id)}"` })}`);
  return `<strong>${esc(profile.alias)}</strong>
    <details><summary>${localized("Access cards and caregivers", "Tarjetas de acceso y familiares")}</summary>
    ${recovery}${family}${links.length ? rowList(links) : ""}</details>`;
}

function teacherDashboard() {
  if (accountOnly()) return accountEntry();
  const classroom = me.classrooms?.find((item) => item.id === selection.classroom);
  const picker = me.classrooms?.length ?
    menu(localized("Classroom", "Clase"), "classroom", me.classrooms.map((item) => [item.id, item.name]), selection.classroom) : "";
  const create = form("classrooms",
    field(localized("Classroom name", "Nombre de la clase"), "name", 'type="text" required maxlength="64" autocomplete="off"') +
    menu(localized("Grade band", "Nivel escolar"), "gradeBand", gradeBands.map((band) => [band, grades(band)]), "6-8"),
    localized("Create classroom", "Crear clase"));
  const setup = classroom ? `<details><summary>${localized("Create another classroom", "Crear otra clase")}</summary>${create}</details>` : create;
  let sections = "";
  if (classroom && detail) {
    const addLearner = features.student ? form("learners",
      field(localized("Learner nickname", "Apodo del estudiante"), "alias", 'type="text" required maxlength="24" autocomplete="off"'),
      localized("Add learner and make card", "Agregar estudiante y crear tarjeta")) : "";
    const roster = detail.learners.length ? rowList(detail.learners.map(teacherLearner)) : "";
    const join = features.student ? panel(localized("Classroom invitation", "Invitación a la clase"),
      `<p>${localized("Use this code to add learners who already have a personal access card.", "Usa este código para agregar a estudiantes que ya tienen una tarjeta personal.")}</p>` +
      form("classroom-invitations", field(localized("Number of learners", "Número de estudiantes"), "limit",
        'type="number" min="1" max="100" required', "30"), localized("Make classroom invitation", "Crear invitación a la clase")) +
      button(localized("Revoke classroom invitation", "Anular invitación a la clase"), { action: "revoke-invitation" })) : "";
    sections = panel(esc(classroom.name), `<p>${esc(grades(classroom.gradeBand))}</p>` +
      button(localized("Archive classroom", "Archivar clase"), { action: "archive" })) +
      teacherAssignments() + teacherProgress() + panel(localized("Learners", "Estudiantes"), addLearner + roster) + join;
  }
  const voice = features.voice ? `<section id="connect-voice" class="connect-panel"></section>` : "";
  return panel(localized("Your classrooms", "Tus clases"), picker + setup) + sections + voice;
}

function learnerDashboard() {
  const family = me.role === "family";
  const learner = family ? me.children.find(({ id }) => selection.learner === id) : me.learner;
  const classrooms = family ? learner?.classrooms ?? [] : me.classrooms;
  const childPicker = family && learner ? menu(localized("Learner", "Estudiante"), "learner",
    me.children.map(({ id, alias }) => [id, alias]), learner.id) : "";
  const classPicker = classrooms.length ? menu(localized("Classroom", "Clase"), "classroom",
    classrooms.map(({ id, name }) => [id, name]), selection.classroom) : "";
  const invitation = family ?
    form("family/redeem", codeField("family"), localized("Accept family invitation", "Aceptar invitación familiar")) :
    form("enroll", codeField("classroom"), localized("Join classroom", "Unirme a la clase"));
  const inviteBlock = family && !learner ? panel(localized("Add a learner", "Agregar estudiante"), invitation) :
    `<details${incoming?.kind === (family ? "family" : "classroom") ? " open" : ""}>
    <summary>${family ? localized("Add another learner", "Agregar a otro estudiante") : localized("Join another classroom", "Unirme a otra clase")}</summary>${invitation}</details>`;
  const welcome = family ? localized("Your learners", "Tus estudiantes") : esc(learner?.alias || localized("My learning", "Mi aprendizaje"));

  let work = "";
  if (learner && detail) {
    const activities = detail.activities ?? [];
    const assignments = detail.assignments ?? [];
    const getActivity = (item) => activities.find((r) => r.activityId === item.activityId);
    const nextItem = assignments.find((item) => !getActivity(item)?.summary?.completed);
    const inProgress = activities.find((item) => item.summary?.started && !item.summary?.completed);
    const next = nextItem || inProgress;
    const path = (item) => safeActivityLink(item, selection.classroom, family ? learner.id : null);
    const featured = next && path(next) ? panel(family ? localized("Continue home practice", "Continuar la práctica en casa") :
      localized("Continue learning", "Continuar aprendiendo"),
      `<p>${missionTitle()} · ${progressStatus(getActivity(next))}</p>` +
      link(localized("Open activity", "Abrir actividad"), path(next), true)) : "";
    const assigned = assignments.length ? rowList(assignments.map((item) =>
      `<strong>${esc(item.activityId === ACTIVITY.id ? missionTitle() : item.title)}</strong><p>${progressStatus(getActivity(item))} ${esc(due(item.dueAt))}</p>
      ${path(item) ? link(localized("Open activity", "Abrir actividad"), path(item)) : ""}`)) :
      `<p>${localized("There is no assigned practice for this class yet.", "Aún no hay actividades asignadas para esta clase.")}</p>`;
    const progress = activities.length ? rowList(activities.map((item) =>
      `<strong>${missionTitle()}</strong><p>${progressStatus(item)}</p>`)) :
      `<p>${localized("Saved activity progress will show here.", "El avance guardado de las actividades aparecerá aquí.")}</p>`;
    const selectedGrade = classrooms.find(({ id }) => id === selection.classroom)?.gradeBand;
    const recommendation = features.recommendations && selectedGrade === "6-8" && !next &&
      !activities.some(({ activityId }) => activityId === ACTIVITY.id)
      ? panel(localized("Try next", "Siguiente sugerencia"),
        `<p>${missionTitle()}</p><p>${localized("Practice making a claim and supporting it with evidence.", "Practica cómo presentar una afirmación y respaldarla con pruebas.")}</p>` +
        link(localized("Open activity", "Abrir actividad"), path({ activityId: ACTIVITY.id })))
      : "";
    work = featured + recommendation +
      (features.assignments ? panel(localized("Assigned practice", "Práctica asignada"), assigned) : "") +
      (features.progress ? panel(localized("Practice progress", "Avance de la práctica"), progress) : "");
  }
  const resourceLinks = family ? link(localized("Family guide", "Guía para familias"), "/access-guide/families/") +
    link(localized("Practice with Luma", "Practicar con Luma"), "/access-guide/families/luma/") :
    link(localized("Explore and practice", "Explorar y practicar"), "/practice/");
  return panel(welcome, childPicker + classPicker + (family && !learner ? "" : inviteBlock)) +
    (family && !learner ? inviteBlock : "") + work +
    panel(family ? localized("Practice together", "Practicar en familia") : localized("More practice", "Más práctica"),
      `<div class="connect-actions">${resourceLinks}</div>`);
}

function invitationCard() {
  if (!pass) return "";
  const url = new URL("/connect/", location.origin);
  url.hash = new URLSearchParams({ [pass.kind]: pass.code });
  const title = {
    student: localized("Personal student access card", "Tarjeta personal de acceso"),
    family: localized("Private family invitation", "Invitación familiar privada"),
    classroom: localized("Classroom invitation", "Invitación a la clase"),
  }[pass.kind];
  const instructions = {
    student: localized("Give this card to the learner. The code works once. Keep this card private.", "Entrega esta tarjeta al estudiante. El código se usa una sola vez. Mantén la tarjeta en privado."),
    family: localized("Give this card to the invited caregiver. They need the invited Google account and this code.", "Entrega esta tarjeta al familiar invitado. Necesita la cuenta de Google invitada y este código."),
    classroom: localized("Learners sign in with their personal card first, then enter this classroom code.", "Los estudiantes inician sesión con su tarjeta personal y luego escriben este código de clase."),
  }[pass.kind];
  const expires = pass.expiresAt ? new Intl.DateTimeFormat(document.documentElement.lang, {
    dateStyle: "medium", timeStyle: "short",
  }).format(pass.expiresAt) : "";
  return `<section class="connect-panel connect-invitation" aria-labelledby="invitation-heading">
    <h3 id="invitation-heading" tabindex="-1">${title}</h3>
    ${pass.label ? `<p><strong>${esc(pass.label)}</strong></p>` : ""}
    <p>${instructions}</p><p>${esc(localized("Open ", "Abre ") + url.origin + url.pathname)}</p>
    <p><code class="connect-code" dir="ltr">${esc(pass.code)}</code></p>
    ${expires ? `<p>${localized("Valid until ", "Válido hasta ")}${esc(expires)}</p>` : ""}
    <div class="connect-qr" data-qr></div>
    <div class="connect-actions">
    ${button(localized("Copy invitation link", "Copiar enlace de invitación"), { action: "copy" })}
    ${button(localized("Print card", "Imprimir tarjeta"), { action: "print" })}
    ${button(localized("Close card", "Cerrar tarjeta"), { action: "close-card" })}
    </div>
  </section>`;
}

const confirmation = () => prompt ? `<section class="connect-panel" aria-labelledby="confirm-change">
  <h3 id="confirm-change" tabindex="-1">${prompt.label()}</h3><p>${prompt.notice()}</p>
  <div class="connect-actions">${button(localized("Confirm", "Confirmar"), { action: "confirm", primary: true })}${button(localized("Cancel", "Cancelar"), { action: "cancel" })}</div>
</section>` : "";

function dashboardHeading() {
  const title = { teacher: localized("Teacher Connect", "Conexión para docentes"),
    student: localized("Student Connect", "Conexión para estudiantes"),
    family: localized("Family Connect", "Conexión para familias") }[me.role];
  const label = me.role === "student" ? localized("Sign out or switch learner", "Cerrar sesión o cambiar de estudiante") :
    localized("Sign out", "Cerrar sesión");
  return `<div class="connect-bar"><h2 tabindex="-1" id="connect-dashboard">${title}</h2>${button(label, { action: "logout" })}</div>`;
}

function render(focus = "") {
  if (suspended) return;
  guest.hidden = Boolean(me.role || locked);
  if (locked) {
    app.innerHTML = panel(localized("Sign out", "Cerrar sesión"),
      `<p>${localized("Connect to the internet to finish signing out on this device.", "Conéctate a internet para terminar de cerrar sesión en este dispositivo.")}</p>
      ${button(localized("Try signing out again", "Volver a intentar cerrar sesión"), { action: "logout" })}`, 2);
  } else if (!me.role) {
    app.innerHTML = publicEntry();
  } else {
    const body = me.role === "teacher" ? teacherDashboard() : learnerDashboard();
    app.innerHTML = dashboardHeading() + confirmation() + invitationCard() + `<div class="connect-pages">${body}</div>`;
  }
  if (app.querySelector("#connect-voice")) {
    const host = app.querySelector("#connect-voice");
    import("./connect-voice-teacher.js").then(({ mountTeacherVoice }) => {
      if (host.isConnected) return mountTeacherVoice(host, me.classrooms);
    }).catch(() => {
      if (host.isConnected) host.textContent = localized("Voice settings are unavailable.", "La configuración de voz no está disponible.");
    });
  }
  if (pass && app.querySelector("[data-qr]")) drawQr();
  if (announcement) show(announcement());
  if (focus) document.querySelector(focus)?.focus();
}

async function drawQr() {
  const card = pass;
  const target = app.querySelector("[data-qr]");
  if (!target) return;
  const url = invitationUrl(card).href;
  try {
    const { qrSvg } = await import("/shared/qr/qr-code.mjs");
    if (target.isConnected && card === pass) target.innerHTML = qrSvg(url, {
      px: 152, label: localized("QR code for the invitation link", "Código QR del enlace de invitación"),
    });
  } catch {
    // The printed URL and manual code remain available.
  }
}

function invitationUrl(card) {
  const url = new URL("/connect/", location.origin);
  url.hash = new URLSearchParams({ [card.kind]: card.code });
  return url;
}

function selectContext() {
  const learners = me.role === "family" ? me.children : [me.learner].filter(Boolean);
  const learner = learners.find((item) => item.id === selection.learner) ?? learners[0];
  const classrooms = me.role === "family" ? learner?.classrooms ?? [] : me.classrooms ?? [];
  const classroom = classrooms.find((item) => item.id === selection.classroom) ?? classrooms[0];
  selection = { learner: learner?.id, classroom: classroom?.id };
}

async function loadContext(current) {
  const { classroom: classroomId, learner: learnerId } = selection;
  if (!classroomId) {
    detail = null;
    return;
  }
  if (me.role === "teacher") {
    const [classroom, report] = await Promise.all([
      api("classroom?" + new URLSearchParams({ id: classroomId })),
      features.progress ? api("progress/report?" + new URLSearchParams({ classroomId })) : null,
    ]);
    if (current === generation) detail = { ...classroom, activities: report?.activities ?? [] };
  } else {
    const params = new URLSearchParams({ classroomId, learnerId });
    const [items, report] = await Promise.all([
      features.assignments ? api("assignments?" + params) : null,
      features.progress ? api("progress/list?" + params) : null,
    ]);
    if (current === generation) detail = { assignments: items?.assignments ?? [], activities: report?.activities ?? [] };
  }
}

async function refresh(current) {
  const profile = await api("me");
  if (current !== generation) return;
  me = profile;
  selectContext();
  await loadContext(current);
}

function clearPrivate() {
  nextScope();
  me = {};
  selection = {};
  detail = null;
  pass = null;
  prompt = null;
  incoming = null;
  announcement = null;
  app.replaceChildren();
  app.inert = false;
  show("");
  showError();
}
function notifySessionChange() {
  channel?.postMessage({ type: "signed-out" });
  try {
    localStorage.setItem(SESSION_EVENT, String(Date.now()));
    localStorage.removeItem(SESSION_EVENT);
  } catch {
    // Storage can be blocked on shared devices.
  }
}
function pendingSignOut(value) {
  try {
    if (value === true) localStorage.setItem(SIGNOUT_PENDING, "1");
    if (value === false) localStorage.removeItem(SIGNOUT_PENDING);
    return localStorage.getItem(SIGNOUT_PENDING) === "1";
  } catch {
    return locked;
  }
}
function receivedClear() {
  clearPrivate();
  locked = pendingSignOut();
  render();
}
channel?.addEventListener("message", (event) => {
  if (event.data?.type === "signed-out") receivedClear();
});
window.addEventListener("storage", (event) => {
  if (event.key === SESSION_EVENT && event.newValue) receivedClear();
});

async function start() {
  suspended = false;
  locked = pendingSignOut();
  if (locked) {
    render();
    await signOut();
  }
  const current = nextScope();
  try {
    const config = await api("config");
    if (current !== generation) return;
    features = config.features;
    if (!locked && (features.teacher || features.student || features.family)) await refresh(current);
    if (current !== generation) return;
  } catch (error) {
    if (current !== generation) return;
    if (Object.keys(features).length) showError(error);
  }
  render();
  if (authFailed && !me.role) showError(new Error("auth-failed"));
}
window.addEventListener("pagehide", () => {
  suspended = true;
  clearPrivate();
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) void start();
});
window.addEventListener("online", () => {
  if (!suspended && pendingSignOut()) void start();
});
document.addEventListener("lp:lang", () => {
  render();
  if (currentError) showError(currentError);
});

function inviteHas(kind, result, label) {
  if (!result.code) return;
  pass = { kind, code: result.code, expiresAt: result.expiresAt, label };
}
function requestConfirmation(path, body, label, notice) {
  prompt = { path, body, label, notice };
  render("#confirm-change");
}
const changed = () => localized("Changes saved.", "Se guardaron los cambios.");

async function operation(run) {
  if (app.inert) return;
  const active = document.activeElement;
  const current = nextScope();
  showError();
  announcement = null;
  show(localized("Working…", "En proceso…"));
  app.inert = true;
  try {
    const focus = await run(current);
    if (current === generation) {
      app.inert = false;
      show("");
      render(focus);
    }
  } catch (error) {
    if (current === generation) {
      app.inert = false;
      show("");
      if (locked) {
        render("[data-action=logout]");
      } else if (active?.isConnected && app.contains(active)) {
        active.focus();
      }
      showError(error);
    }
  }
}

app.addEventListener("submit", (event) => {
  const formEl = event.target.closest("form[data-form]");
  if (!formEl) return;
  event.preventDefault();
  const path = formEl.dataset.form;
  const body = Object.fromEntries(new FormData(formEl));
  if (me.role === "teacher" && path !== "classrooms") body.classroomId = selection.classroom;
  if (formEl.dataset.learner) body.learnerId = formEl.dataset.learner;
  if (path === "classroom-invitations") body.limit = Number(body.limit);
  if (path === "assignments") {
    body.activityId = ACTIVITY.id;
    body.dueAt = body.dueAt ? new Date(body.dueAt + "T23:59:59").getTime() : null;
  }
  const learner = detail?.learners?.find(({ id }) => id === body.learnerId);
  void operation(async (current) => {
    const result = await api(path, body);
    if (current !== generation) return "";
    pass = null;
    if (path === "classrooms") selection.classroom = result.classroom.id;
    if (path === "learners") inviteHas("student", result, result.learner.alias);
    if (path === "family-invitations") inviteHas("family", result, learner?.alias);
    if (path === "classroom-invitations") inviteHas("classroom", result, detail?.classroom?.name);
    if (path === "auth/student") notifySessionChange();
    if (incoming?.kind !== "classroom" || path === "enroll") incoming = null;
    await refresh(current);
    if (current !== generation) return "";
    announcement = changed;
    return pass ? "#invitation-heading" : "#connect-dashboard";
  });
});

app.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLSelectElement) || !me.role) return;
  const { name, value } = event.target;
  if (!["classroom", "learner"].includes(name)) return;
  selection[name] = value;
  selectContext();
  detail = null;
  pass = null;
  prompt = null;
  render();
  void operation(async (current) => {
    await loadContext(current);
    return `select[name="${name}"]`;
  });
});

async function signOut() {
  clearPrivate();
  locked = true;
  pendingSignOut(true);
  notifySessionChange();
  render();
  await operation(async (current) => {
    await api("auth/logout", {});
    if (current !== generation) return "";
    pendingSignOut(false);
    notifySessionChange();
    locked = false;
    announcement = () => localized("Signed out.", "Sesión cerrada.");
    return "#connect-title";
  });
}

app.addEventListener("click", (event) => {
  const control = event.target.closest("button[data-action]");
  if (!control) return;
  const { action, learner, family, assignment } = control.dataset;
  const classroomId = selection.classroom;
  if (action === "logout") {
    void signOut();
    return;
  }
  if (action === "print" && pass) {
    document.body.classList.add("connect-print");
    try { window.print(); } finally { document.body.classList.remove("connect-print"); }
    return;
  }
  if (action === "copy" || action === "copy-incoming") {
    const text = action === "copy" && pass ? invitationUrl(pass).href : incoming?.code;
    if (!text) return;
    const copyFailed = () => show(localized("Select the code to copy it.", "Selecciona el código para copiarlo."));
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => show(localized("Copied.", "Copiado."))).catch(copyFailed);
    } else {
      copyFailed();
    }
    return;
  }
  if (["close-card", "cancel"].includes(action)) {
    if (action === "close-card") pass = null;
    prompt = null;
    render("#connect-dashboard");
    return;
  }
  if (action === "confirm" && prompt) {
    const { path, body } = prompt;
    void operation(async (current) => {
      const label = detail?.learners?.find(({ id }) => id === body.learnerId)?.alias;
      const result = await api(path, body);
      if (current !== generation) return "";
      prompt = null;
      pass = null;
      if (["student-invitations", "student-device-invitations"].includes(path)) inviteHas("student", result, label);
      await refresh(current);
      if (current !== generation) return "";
      announcement = changed;
      return pass ? "#invitation-heading" : "#connect-dashboard";
    });
    return;
  }
  if (action === "archive") requestConfirmation("archive", { classroomId },
    () => localized("Archive this classroom?", "¿Archivar esta clase?"),
    () => localized("Learners and families will lose access to this classroom.", "Los estudiantes y las familias perderán el acceso a esta clase."));
  if (action === "new-device") requestConfirmation("student-device-invitations", { classroomId, learnerId: learner },
    () => localized("Make a card for another device?", "¿Crear una tarjeta para otro dispositivo?"),
    () => localized("The learner can use this card once. Devices already signed in will stay connected.", "El estudiante puede usar esta tarjeta una vez. Los dispositivos con sesión iniciada seguirán conectados."));
  if (action === "replace-student") requestConfirmation("student-invitations", { classroomId, learnerId: learner },
    () => localized("Replace this learner’s access card?", "¿Reemplazar la tarjeta de este estudiante?"),
    () => localized("They will be signed out on their other devices.", "Se cerrará su sesión en los demás dispositivos."));
  if (action === "remove-family") requestConfirmation("family/revoke", { classroomId, learnerId: learner, familyId: family },
    () => localized("Remove this caregiver’s access?", "¿Quitar el acceso a este familiar?"),
    () => localized("They will lose access to this learner’s practice for this class.", "Perderá el acceso a la práctica de este estudiante en esta clase."));
  if (action === "revoke-invitation") requestConfirmation("classroom-invitations/revoke", { classroomId },
    () => localized("Revoke the classroom invitation?", "¿Anular la invitación a la clase?"),
    () => localized("The current classroom code will stop working.", "El código actual de la clase dejará de funcionar."));
  if (action === "close-assignment") requestConfirmation("assignments/archive", { classroomId, assignmentId: assignment },
    () => localized("Archive this assignment?", "¿Archivar esta actividad?"),
    () => localized("The assignment will no longer appear in this classroom.", "La actividad ya no aparecerá en esta clase."));
});

void start();
