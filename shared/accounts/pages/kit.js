// Small shared parts of the account pages: words, escaping, errors, login cards.
export { api, patchMark, readMark } from "../device.js";

export const isEs = () => document.documentElement.lang === "es";
export const t = (en, es) => (isEs() ? es : en);
const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
export const $ = (selector, root = document) => root.querySelector(selector);
export const titleOf = (item) => (isEs() && item.titleEs) || item.title;
const locale = () => (isEs() ? "es" : "en");
export const day = (ms) =>
  new Intl.DateTimeFormat(locale(), { weekday: "short", month: "short", day: "numeric" }).format(
    ms,
  );
export const when = (ms) =>
  new Intl.DateTimeFormat(locale(), { dateStyle: "medium", timeStyle: "short" }).format(ms);
export const BANDS = () => [
  ["K-2", t("Kindergarten to Grade 2", "Kínder a 2.º grado")],
  ["3-5", t("Grades 3 to 5", "Grados 3 a 5")],
  ["6-8", t("Grades 6 to 8", "Grados 6 a 8")],
];
export const DOMAIN = {
  listening: () => t("Listening", "Escuchar"),
  speaking: () => t("Speaking", "Hablar"),
  reading: () => t("Reading", "Leer"),
  writing: () => t("Writing", "Escribir"),
  mixed: () => t("Mixed skills", "Varias destrezas"),
};
export const className = (c) => [c.name, c.section].filter(Boolean).join(" · ");

const ERRORS = {
  offline: () =>
    t(
      "No internet right now. Check the connection and try again.",
      "No hay internet en este momento. Revisa la conexión e inténtalo de nuevo.",
    ),
  "wrong-login": () =>
    t(
      "That login name and PIN do not match. Check your card and try again.",
      "Ese nombre de acceso y ese PIN no coinciden. Revisa tu tarjeta e inténtalo de nuevo.",
    ),
  locked: () =>
    t(
      "Too many tries. Wait a few minutes, then try again.",
      "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
    ),
  "ask-teacher": () =>
    t(
      "This login is locked. Ask your teacher for a new PIN.",
      "Este acceso está bloqueado. Pide un PIN nuevo a tu maestro.",
    ),
  "try-later": () =>
    t(
      "Too many tries from here. Wait a few minutes.",
      "Demasiados intentos desde aquí. Espera unos minutos.",
    ),
  waiting: () =>
    t(
      "Your teacher has not said yes yet. Ask them, then try again.",
      "Tu maestro todavía no ha aceptado. Pregúntale e inténtalo de nuevo.",
    ),
  "invalid-code": () =>
    t(
      "That code does not work. Check it, or ask for a new one.",
      "Ese código no funciona. Revísalo o pide uno nuevo.",
    ),
  "invalid-alias": () =>
    t(
      "Use a first name, a nickname or initials. No numbers in a row and no email.",
      "Usa un nombre, un apodo o iniciales. Sin números seguidos ni correo.",
    ),
  "weak-pin": () =>
    t(
      "Pick a PIN that is harder to guess. Not 1234, and not the same number four times.",
      "Elige un PIN más difícil de adivinar. Ni 1234 ni el mismo número cuatro veces.",
    ),
  "already-joined": () =>
    t(
      "You already asked to join, or you are in this class.",
      "Ya pediste unirte o ya estás en esta clase.",
    ),
  "join-off": () =>
    t(
      "Joining is turned off right now. Ask your teacher.",
      "Ahora no se puede unir a clases. Pregunta a tu maestro.",
    ),
  "join-demo": () =>
    t(
      "This is a sample class. Students cannot join it.",
      "Esta es una clase de muestra. Los estudiantes no pueden unirse.",
    ),
  "duplicate-name": () =>
    t(
      "Two students have the same name. Add an initial so you can tell them apart.",
      "Dos estudiantes tienen el mismo nombre. Agregue una inicial para distinguirlos.",
    ),
  "class-full": () => t("This class is full.", "Esta clase está llena."),
  "invalid-classroom": () =>
    t("Type a class name and choose grades.", "Escriba un nombre de clase y elija los grados."),
  "invalid-group": () =>
    t(
      "Name the group and choose at least one student.",
      "Nombre el grupo y elija al menos un estudiante.",
    ),
  "invalid-limit": () => t("Type a number from 1 to 30.", "Escriba un número del 1 al 30."),
  "invalid-label": () =>
    t(
      "Type your name and school so the site owner knows who is asking.",
      "Escriba su nombre y escuela para que el responsable del sitio sepa quién lo pide.",
    ),
  "invalid-email": () => t("Check the email address.", "Revise el correo electrónico."),
  "invalid-assignment": () =>
    t(
      "Choose an activity, and a due date within a year.",
      "Elija una actividad y una fecha de entrega dentro de un año.",
    ),
  "recovery-unavailable": () =>
    t(
      "Only the class that made this account can do that.",
      "Solo la clase que creó esta cuenta puede hacerlo.",
    ),
  "teacher-unavailable": () =>
    t(
      "No approved teacher at your school has that code.",
      "Ningún maestro aprobado de su escuela tiene ese código.",
    ),
  "made-up-only": () =>
    t(
      "Your classes hold made-up students only, so this is turned off.",
      "Sus clases solo tienen estudiantes ficticios, así que esto está desactivado.",
    ),
  "feedback-empty": () =>
    t("Write a comment, or choose a rating.", "Escriba un comentario o elija una calificación."),
  "newer-version": () =>
    t(
      "The student turned in a newer version. Open that one.",
      "El estudiante entregó una versión más nueva. Abra esa.",
    ),
  "no-revision": () =>
    t(
      "This assignment does not take a second version.",
      "Esta actividad no acepta una segunda versión.",
    ),
  "nothing-to-submit": () =>
    t(
      "There is nothing to send yet. Do some of the activity, or write a note to your teacher.",
      "Todavía no hay nada que enviar. Haz parte de la actividad o escribe una nota a tu maestro.",
    ),
  "already-submitted": () => t("You already turned this in.", "Ya entregaste esto."),
  "confirm-needed": () =>
    t("Type the name exactly to confirm.", "Escriba el nombre exactamente para confirmar."),
  "consent-needed": () =>
    t("Read and check the permission box first.", "Primero lea y marque la casilla de permiso."),
  "family-off": () =>
    t(
      "Family accounts are not open yet. Practice works without one.",
      "Las cuentas familiares aún no están abiertas. Se puede practicar sin una.",
    ),
  "real-students-off": () =>
    t(
      "Accounts for real students are turned off for this site.",
      "Las cuentas para estudiantes reales están desactivadas en este sitio.",
    ),
  unauthorized: () =>
    t("You are signed out. Sign in again.", "Tu sesión se cerró. Inicia sesión de nuevo."),
};
export const message = (code) =>
  (
    ERRORS[code] ??
    (() =>
      t(
        "That did not work. Try again in a minute.",
        "No funcionó. Inténtalo de nuevo en un minuto.",
      ))
  )();

/** One live region for news and one for problems, drawn by the page shell. */
export function say(text) {
  const status = $("[data-acct-status]");
  const alert = $("[data-acct-error]");
  alert.textContent = "";
  status.textContent = text;
}
export function problem(code) {
  $("[data-acct-status]").textContent = "";
  const alert = $("[data-acct-error]");
  alert.textContent = message(code);
  alert.scrollIntoView({ block: "nearest" });
}
export const focusOn = (node) => {
  if (!node) return;
  if (!node.matches("a,button,input,select,textarea,[tabindex]")) node.tabIndex = -1;
  node.focus();
};
/** Disables a form while it is being sent, so two presses send one. */
export async function sending(form, run) {
  if (form.dataset.busy) return;
  form.dataset.busy = "1";
  const buttons = [...form.querySelectorAll("button")];
  for (const button of buttons) button.disabled = true;
  try {
    await run();
  } finally {
    delete form.dataset.busy;
    for (const button of buttons) button.disabled = false;
  }
}
export const field = (label, name, { type = "text", value = "", hint = "", attrs = "" } = {}) =>
  `<label class="ac-field"><span>${label}</span>${hint ? `<small id="${name}-hint">${hint}</small>` : ""}<input type="${type}" name="${name}" value="${esc(value)}"${hint ? ` aria-describedby="${name}-hint"` : ""} ${attrs}></label>`;
export const choose = (label, name, options, value = "") =>
  `<label class="ac-field"><span>${label}</span><select name="${name}">${options.map(([id, text]) => `<option value="${esc(id)}"${id === value ? " selected" : ""}>${esc(text)}</option>`).join("")}</select></label>`;

/**
 * Login cards to print, in English and Spanish. The QR holds the sign-in address only. The PIN is on paper and nowhere
 * else, and the page cannot show it again.
 */
export function cardsHtml(cards) {
  const site = `${location.host}/connect/`;
  return `<section class="ac-cards" aria-labelledby="cards-title" data-cards>
    <div class="ac-cards-head no-print"><h2 id="cards-title" tabindex="-1">${t("Login cards", "Tarjetas de acceso")}</h2>
      <p>${t("Print or write these down now. For safety, a PIN is shown one time only.", "Imprima o anote esto ahora. Por seguridad, cada PIN se muestra una sola vez.")}</p>
      <div class="ac-actions"><button type="button" class="btn" data-print-cards>${t("Print cards", "Imprimir tarjetas")}</button>
      <button type="button" class="btn secondary" data-print-sheet>${t("Print class sheet", "Imprimir hoja de la clase")}</button>
      <button type="button" class="btn ghost" data-close-cards>${t("Done, hide the PINs", "Listo, ocultar los PIN")}</button></div></div>
    <ul class="ac-card-list">${cards
      .map(
        (c) => `<li class="ac-card"><div><strong class="ac-card-name">${esc(c.alias)}</strong>
        <dl><dt>Login name <span lang="es">/ Nombre de acceso</span></dt><dd class="ac-code">${esc(c.loginId)}</dd>
        <dt>PIN</dt><dd class="ac-code">${esc(c.pin)}</dd></dl></div>
        <div class="ac-qr" data-qr aria-hidden="true"></div>
        <p>1. Go to ${esc(site)} or scan. 2. Type your login name and PIN. 3. Pick up where you stopped.<br><span lang="es">1. Entra a ${esc(site)} o escanea. 2. Escribe tu nombre de acceso y PIN. 3. Sigue donde te quedaste.</span></p>
        <p class="ac-card-family">Families: use this card at home to see saved work. Keep it private. <span lang="es">Familias: usen esta tarjeta en casa para ver el trabajo guardado. Guárdenla en privado.</span></p></li>`,
      )
      .join("")}</ul>
    <table class="ac-sheet"><caption>${t("Class login sheet. Keep it private.", "Hoja de acceso de la clase. Guárdela en privado.")}</caption><thead><tr><th scope="col">${t("Student", "Estudiante")}</th><th scope="col">${t("Login name", "Nombre de acceso")}</th><th scope="col">PIN</th></tr></thead>
    <tbody>${cards.map((c) => `<tr><th scope="row">${esc(c.alias)}</th><td class="ac-code">${esc(c.loginId)}</td><td class="ac-code">${esc(c.pin)}</td></tr>`).join("")}</tbody></table>
  </section>`;
}
export async function wireCards(root, close) {
  const box = $("[data-cards]", root);
  if (!box) return;
  const print = (mode) => {
    document.body.classList.add("ac-printing", mode);
    try {
      window.print();
    } finally {
      document.body.classList.remove("ac-printing", mode);
    }
  };
  $("[data-print-cards]", box).addEventListener("click", () => print("ac-print-cards"));
  $("[data-print-sheet]", box).addEventListener("click", () => print("ac-print-sheet"));
  $("[data-close-cards]", box).addEventListener("click", close);
  try {
    const { qrSvg } = await import("/shared/qr/qr-code.mjs");
    const svg = qrSvg(`${location.origin}/connect/`, { px: 96, label: "" });
    for (const node of box.querySelectorAll("[data-qr]")) node.innerHTML = svg;
  } catch {
    // The address is printed on the card as text.
  }
}
export function download(name, text, type = "application/json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
/** Language changes redraw the page. Anything typed but not sent is put back. */
export function onLanguage(draw) {
  document.addEventListener("lp:lang", () => {
    const typed = [
      ...document.querySelectorAll("#acct input:not([type=checkbox]),#acct textarea,#acct select"),
    ].map((n) => [n.form?.dataset.form, n.name, n.value]);
    draw();
    for (const [form, name, value] of typed) {
      const node = name && $(`#acct ${form ? `[data-form="${form}"] ` : ""}[name="${name}"]`);
      if (node) node.value = value;
    }
  });
}
