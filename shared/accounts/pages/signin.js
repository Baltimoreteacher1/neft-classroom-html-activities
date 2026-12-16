// /connect/: students and families sign in, students ask to join a class, and everyone signs out here. Signing out
// happens on this page because no activity is running on it, so nothing can save again while the browser is cleared.
import {
  announce,
  clearRecordings,
  clearStudentWork,
  forgetAccount,
  guestItems,
  readMark,
  setGuestAside,
  writeMark,
} from "../device.js";
import { createSync } from "../sync.js";
import {
  $,
  api,
  esc,
  field,
  focusOn,
  message,
  onLanguage,
  problem,
  say,
  sending,
  t,
} from "./kit.js";

const app = $("#acct");
const reason = location.hash.slice(1).split("=")[0];
let features = null;
let view = "start";
let pending = null;
let joined = null;

const CODE = 'autocomplete="off" autocapitalize="none" spellcheck="false"';
const PIN = 'inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off"';

function startView() {
  const note = {
    idle: t(
      "This computer was left alone, so we signed you out. Your saved work is safe.",
      "Esta computadora quedó sin usar, así que cerramos tu sesión. Tu trabajo guardado está a salvo.",
    ),
    expired: t("Please sign in again to keep going.", "Inicia sesión de nuevo para continuar."),
    out: t("You are signed out.", "Tu sesión está cerrada."),
  }[reason];
  const mark = readMark();
  return `${note ? `<p class="ac-note">${note}</p>` : ""}
  <div class="ac-split"><section class="ac-panel ac-panel-main"><h2>${t("Students", "Estudiantes")}</h2>
    <form data-form="signin" class="ac-form">
      ${field(t("Login name", "Nombre de acceso"), "loginId", { hint: t("It is on your card, like otter-7K3QM.", "Está en tu tarjeta, como otter-7K3QM."), attrs: `required maxlength="20" ${CODE}` })}
      ${field(t("PIN (4 numbers)", "PIN (4 números)"), "pin", { type: "password", attrs: `required ${PIN}` })}
      <label class="ac-check"><input type="checkbox" name="trusted"> <span>${t("This is my own device. Keep me signed in.", "Este es mi propio dispositivo. Mantener la sesión.")}</span></label>
      <button class="btn" type="submit">${t("Sign in", "Entrar")}</button>
    </form>
    <p><button type="button" class="ac-link" data-view="join">${t("My teacher gave me a class code", "Mi maestro me dio un código de clase")}</button></p>
    <p class="muted">${t("Lost your card? Ask your teacher for a new PIN.", "¿Perdiste tu tarjeta? Pide un PIN nuevo a tu maestro.")}</p>
    ${mark && mark.role !== "teacher" ? `<p><button type="button" class="ac-link" data-clear>${t("Not you? Clear this computer.", "¿No eres tú? Borra los datos de esta computadora.")}</button></p>` : ""}
  </section>
  <div><section class="ac-panel"><h2>${t("Families", "Familias")}</h2>
    <p>${t("If your child has a card from school, use it here to see their saved work.", "Si su hijo tiene una tarjeta de la escuela, úsela aquí para ver su trabajo guardado.")}</p>
    ${features?.family ? `<p>${t("No card? Make a family account and a profile for each child.", "¿No tiene tarjeta? Cree una cuenta familiar y un perfil para cada niño.")}</p><a class="btn secondary" href="/api/connect/auth/start?role=family&return=family">${t("Family sign in with Google", "Acceso familiar con Google")}</a>` : `<p class="muted">${message("family-off")}</p>`}
  </section>
  <section class="ac-panel"><h2>${t("Just want to practice?", "¿Solo quieres practicar?")}</h2>
    <p>${t("You do not need an account. Your work stays on this device.", "No necesitas una cuenta. Tu trabajo se queda en este dispositivo.")}</p>
    <a class="btn secondary" href="/practice/">${t("Practice without an account", "Practicar sin cuenta")}</a></section></div></div>`;
}
function joinView() {
  if (joined)
    return `<section class="ac-panel ac-panel-main"><h2 tabindex="-1">${t("Write this down", "Anota esto")}</h2>
      <p>${t("This is your login name. You need it and your PIN every time.", "Este es tu nombre de acceso. Lo necesitas con tu PIN cada vez.")}</p>
      <p class="ac-code ac-code-big">${esc(joined)}</p>
      <p>${t("Now tell your teacher. When they say yes, you can sign in.", "Ahora avísale a tu maestro. Cuando acepte, podrás entrar.")}</p>
      <button type="button" class="btn" data-view="start">${t("I wrote it down", "Ya lo anoté")}</button></section>`;
  return `<section class="ac-panel ac-panel-main"><h2 tabindex="-1">${t("Join a class", "Unirse a una clase")}</h2><form data-form="join" class="ac-form">
    ${field(t("Class code", "Código de clase"), "code", { attrs: `required maxlength="12" ${CODE}` })}
    ${field(t("First name or nickname", "Nombre o apodo"), "alias", { hint: t("Do not type your last name.", "No escribas tu apellido."), attrs: 'required maxlength="30" autocomplete="off"' })}
    ${field(t("Make a PIN (4 numbers)", "Crea un PIN (4 números)"), "pin", { hint: t("Pick one you will remember. Do not share it.", "Elige uno que recuerdes. No lo compartas."), type: "password", attrs: `required ${PIN}` })}
    ${field(t("Type the PIN again", "Escribe el PIN otra vez"), "again", { type: "password", attrs: `required ${PIN}` })}
    <div class="ac-actions"><button class="btn" type="submit">${t("Ask to join", "Pedir unirme")}</button>
    <button type="button" class="btn ghost" data-view="start">${t("Back", "Volver")}</button></div></form></section>`;
}
function guestView() {
  const count = guestItems().length;
  return `<section class="ac-panel ac-panel-main"><h2 tabindex="-1">${t("Is this your work?", "¿Este trabajo es tuyo?")}</h2>
    <p>${t(`Someone practiced on this computer without signing in. It has ${count} saved ${count === 1 ? "item" : "items"}.`, `Alguien practicó en esta computadora sin iniciar sesión. Hay ${count} ${count === 1 ? "elemento guardado" : "elementos guardados"}.`)}</p>
    <div class="ac-actions"><button type="button" class="btn" data-guest="aside">${t("No, it is not mine", "No, no es mío")}</button>
    <button type="button" class="btn secondary" data-guest="mine">${t("Yes, add it to my account", "Sí, agrégalo a mi cuenta")}</button></div>
    <p class="muted">${t("If you are not sure, choose No. It will still be here after you sign out, except voice recordings.", "Si no sabes, elige No. Seguirá aquí cuando cierres tu sesión, excepto las grabaciones de voz.")}</p></section>`;
}
function outView() {
  return `<section class="ac-panel ac-panel-main"><h2 tabindex="-1">${t("Some work is only on this computer", "Hay trabajo solo en esta computadora")}</h2>
    <p>${t("We could not send it to your account yet. If you sign out now, it will be lost.", "Todavía no pudimos enviarlo a tu cuenta. Si cierras la sesión ahora, se perderá.")}</p>
    <div class="ac-actions"><button type="button" class="btn" data-out="retry">${t("Try again to save it", "Intentar guardarlo otra vez")}</button>
    <button type="button" class="btn secondary" data-out="lose">${t("Sign out anyway", "Cerrar sesión de todos modos")}</button></div></section>`;
}
const VIEWS = {
  start: startView,
  join: joinView,
  guest: guestView,
  out: outView,
  working: () => `<p class="ac-panel">${t("One moment…", "Un momento…")}</p>`,
};
function draw(focus = true) {
  app.innerHTML = VIEWS[view]();
  if (focus && view !== "start") focusOn($("h2", app));
}
const show = (next) => {
  view = next;
  draw();
};

/** After the server says yes: whose work is in this browser? */
async function settle(account, shared) {
  const before = readMark();
  if (
    before &&
    before.role !== "teacher" &&
    (before.id !== account.id || before.role !== account.role)
  ) {
    // Someone else was signed in here and never signed out. Their unsent work cannot go to this account.
    await clearStudentWork();
    localStorage.removeItem("tlp-account");
  }
  const same = before?.id === account.id && before.role === account.role;
  const ready = {
    role: "student",
    id: account.id,
    shared,
    at: Date.now(),
    ...(same ? { base: before.base, cursor: before.cursor } : {}),
  };
  if (!same && guestItems().length) {
    pending = ready;
    return show("guest");
  }
  if (!same) {
    setGuestAside();
    await clearRecordings();
  }
  return open(ready);
}
async function open(mark) {
  if (!writeMark(mark)) return problem("unavailable");
  announce("signed-in");
  show("working");
  const sync = createSync({});
  await sync.pull();
  // Anything that does not go up now is still in this browser, and the next page sends it.
  await sync.flush();
  sync.stop();
  location.replace("/connect/learning/");
}

async function signOut({ lose = false } = {}) {
  show("working");
  const mark = readMark();
  if (mark && mark.role !== "teacher" && !lose) {
    const sync = createSync({ learnerId: mark.role === "family" ? mark.learner : undefined });
    const ended = mark.role === "family" && !mark.learner;
    const done =
      ended ||
      (await Promise.race([sync.flush(), new Promise((r) => setTimeout(r, 12_000, false))]));
    const left = ended ? 0 : sync.pending();
    sync.stop();
    if (left || (!done && !ended)) return show("out");
  }
  const result = await api("auth/logout", {});
  // Offline: the browser is cleared now; the session itself ends by its own time limit.
  await forgetAccount();
  history.replaceState(null, "", "/connect/");
  document.dispatchEvent(new CustomEvent("tlp:account"));
  show("start");
  say(
    result.ok
      ? t(
          "You are signed out. This computer is clear.",
          "Cerraste tu sesión. Esta computadora quedó limpia.",
        )
      : t(
          "This computer is clear. Close the browser window too.",
          "Esta computadora quedó limpia. Cierra también la ventana del navegador.",
        ),
  );
}

app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const body = Object.fromEntries(new FormData(form));
  void sending(form, async () => {
    if (form.dataset.form === "signin") {
      const trusted = body.trusted === "on";
      const result = await api("pin/signin", { loginId: body.loginId, pin: body.pin, trusted });
      if (!result.ok) return problem(result.error);
      const account = await api("account");
      if (!account.ok || account.role !== "student") return problem(account.error ?? "unavailable");
      await settle(account, !trusted);
    } else {
      if (body.pin !== body.again) {
        $("[data-acct-error]").textContent = t(
          "The two PINs are not the same.",
          "Los dos PIN no son iguales.",
        );
        return;
      }
      const result = await api("join", { code: body.code, alias: body.alias, pin: body.pin });
      if (!result.ok) return problem(result.error);
      joined = result.loginId;
      say("");
      show("join");
    }
  });
});
app.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.view) {
    joined = button.dataset.view === "start" ? null : joined;
    show(button.dataset.view);
  }
  if (button.dataset.guest === "aside" && pending) {
    if (!setGuestAside()) return problem("unavailable");
    void clearRecordings().then(() => open(pending));
  }
  if (button.dataset.guest === "mine" && pending) void open(pending);
  if (button.dataset.out) void signOut({ lose: button.dataset.out === "lose" });
  if (button.hasAttribute("data-clear")) void signOut({ lose: true });
});

async function start() {
  const config = await api("config");
  features = config.features ?? {};
  if (!features.accounts) {
    // The older Connect pilot page, and its "not available" message, for a site without accounts.
    app.remove();
    $("#connect-legacy").hidden = false;
    return import("/lp/assets/connect-ui.js");
  }
  // This tab may hold the last student's page state even though another tab signed them out.
  if (reason === "out") sessionStorage.clear();
  if (reason === "logout" || reason === "idle") return signOut();
  const account = await api("account");
  const mark = readMark();
  if (account.ok && account.role === "student" && mark?.id === account.id)
    return location.replace("/connect/learning/");
  // A session with no matching mark: this browser was cleared by hand. Start clean.
  if (account.ok && account.role === "student") await api("auth/logout", {});
  if (account.ok && account.role === "family") return location.replace("/connect/family/");
  draw(false);
  onLanguage(() => draw(false));
}
void start();
