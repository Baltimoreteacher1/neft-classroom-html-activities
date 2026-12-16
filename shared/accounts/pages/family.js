// /connect/family/: a guardian's children, permission, and the controls only a guardian has.
import { clearRecordings, clearStudentWork, setGuestAside, writeMark } from "../device.js";
import { createSync } from "../sync.js";
import {
  $,
  api,
  BANDS,
  cardsHtml,
  choose,
  download,
  esc,
  field,
  focusOn,
  onLanguage,
  problem,
  readMark,
  say,
  sending,
  t,
  wireCards,
} from "./kit.js";

const app = $("#acct");
let me = null;
let home = null;
let cards = null;
let asking = null;

const signedOut = (
  features,
) => `<section class="ac-panel ac-panel-main"><h2>${t("Family account", "Cuenta familiar")}</h2>
  ${features?.family ? `<p>${t("Sign in with a Google account. Then make a profile for each child. Children do not need an email.", "Inicie sesión con una cuenta de Google. Luego cree un perfil para cada niño. Los niños no necesitan correo.")}</p><a class="btn" href="/api/connect/auth/start?role=family&return=family">${t("Sign in with Google", "Iniciar sesión con Google")}</a>` : `<p>${t("Family accounts are not open yet. You can practice together now without one.", "Las cuentas familiares aún no están abiertas. Pueden practicar juntos ahora sin una.")}</p><a class="btn" href="/access-practice-lab/family-start">${t("Practice together", "Practiquen juntos")}</a>`}
  <p><a href="/connect/">${t("My child has a card from school", "Mi hijo tiene una tarjeta de la escuela")}</a></p></section>`;

const childHtml = (c) => `<li class="ac-panel"><h3>${esc(c.alias)}</h3>
  <div class="ac-actions"><button type="button" class="btn" data-open="${esc(c.id)}"${c.own ? "" : " data-linked"}>${c.own ? t("See work and practice", "Ver su trabajo y practicar") : t("See school work", "Ver el trabajo de la escuela")}</button></div>
  ${
    c.own
      ? `<details><summary>${t("Manage this profile", "Administrar este perfil")}</summary>
    <p>${t("Login name", "Nombre de acceso")}: <span class="ac-code">${esc(c.loginId)}</span></p>
    <div class="ac-actions"><button type="button" class="btn small secondary" data-reset="${esc(c.id)}">${t("Make a new PIN", "Crear un PIN nuevo")}</button>
    <button type="button" class="btn small secondary" data-export="${esc(c.id)}">${t("Download everything saved", "Descargar todo lo guardado")}</button>
    <button type="button" class="btn small secondary" data-delete="${esc(c.id)}">${t("Delete this profile", "Eliminar este perfil")}</button></div>
    ${asking === c.id ? `<div class="ac-note" role="group" aria-label="${t("Confirm", "Confirmar")}"><p>${t("This deletes the profile and all of its saved work. It cannot be undone.", "Esto elimina el perfil y todo su trabajo guardado. No se puede deshacer.")}</p><div class="ac-actions"><button type="button" class="btn small" data-delete-yes="${esc(c.id)}">${t("Delete it", "Eliminar")}</button><button type="button" class="btn small secondary" data-delete-no>${t("Keep it", "Conservar")}</button></div></div>` : ""}
    <form data-form="join" data-child="${esc(c.id)}" class="ac-form">${field(t("Connect to a teacher with a class code", "Conectar con un maestro con un código de clase"), "code", { attrs: 'required maxlength="12" autocomplete="off"' })}<button class="btn small secondary" type="submit">${t("Ask to join", "Pedir unirse")}</button></form></details>`
      : `<p class="muted">${t("This is a school account. The teacher manages it.", "Esta es una cuenta de la escuela. La administra el maestro.")}</p>`
  }</li>`;

function draw() {
  app.innerHTML = `${cards ? cardsHtml(cards) : ""}
  <section aria-labelledby="ch-title"><h2 id="ch-title">${t("My children", "Mis hijos")}</h2>${home.children.length ? `<ul class="ac-children">${home.children.map(childHtml).join("")}</ul>` : `<p>${t("Add a child below to start.", "Agregue a un niño abajo para empezar.")}</p>`}</section>
  <section class="ac-panel"><h2>${t("Add a child", "Agregar a un niño")}</h2><form data-form="child" class="ac-form">
    ${field(t("First name or nickname", "Nombre o apodo"), "alias", { hint: t("No last name, birthday or school.", "Sin apellido, fecha de nacimiento ni escuela."), attrs: 'required maxlength="30" autocomplete="off"' })}
    ${choose(t("Grades", "Grados"), "gradeBand", BANDS(), "3-5")}${choose(
      t("Language", "Idioma"),
      "lang",
      [
        ["en", "English"],
        ["es", "Español"],
      ],
      document.documentElement.lang,
    )}
    <div class="ac-consent"><h3>${t("Your permission", "Su permiso")}</h3><ul>
      <li>${t("We save the name you type, a login name, a scrambled PIN, and the work your child does here.", "Guardamos el nombre que escriba, un nombre de acceso, un PIN cifrado y el trabajo que su hijo haga aquí.")}</li>
      <li>${t("We use it only to save and show that work. No ads, no selling, no AI training.", "Lo usamos solo para guardar y mostrar ese trabajo. Sin anuncios, sin ventas y sin entrenar IA.")}</li>
      <li>${t("A teacher sees it only if you connect your child to a class.", "Un maestro lo ve solo si usted conecta a su hijo con una clase.")}</li>
      <li>${t("You can download or delete it here at any time.", "Puede descargarlo o eliminarlo aquí en cualquier momento.")} <a href="/about/privacy/#accounts">${t("Read the privacy page", "Leer la página de privacidad")}</a></li></ul>
      <label class="ac-check"><input type="checkbox" name="agree" required> <span>${t("I am this child's parent or guardian, and I give permission.", "Soy madre, padre o tutor de este niño y doy permiso.")}</span></label></div>
    <button class="btn" type="submit">${t("Make the profile", "Crear el perfil")}</button></form></section>
  <section class="ac-panel"><h2>${t("Invited by a teacher?", "¿Le invitó un maestro?")}</h2><form data-form="link" class="ac-form">${field(t("Invitation code", "Código de invitación"), "code", { hint: t("It starts with F- and works once, for the email the teacher typed.", "Empieza con F- y sirve una vez, para el correo que escribió el maestro."), attrs: 'required maxlength="60" autocomplete="off" autocapitalize="none" spellcheck="false"' })}<button class="btn secondary" type="submit">${t("Add this child", "Agregar a este niño")}</button></form></section>
  <section><h2>${t("Learn at home", "Aprender en casa")}</h2><p><a href="/access-guide/families/resources/">${t("Pages to print", "Páginas para imprimir")}</a> · <a href="/access-guide/families/">${t("What your child is learning", "Lo que aprende su hijo")}</a> · <a href="/access-practice-lab/family-start">${t("Practice together", "Practiquen juntos")}</a></p></section>`;
  void wireCards(app, () => {
    cards = null;
    draw();
  });
}
async function load() {
  const result = await api("family/home");
  if (!result.ok) {
    problem(result.error);
    return false;
  }
  home = result;
  return true;
}
/** Opening a child loads that child's work into this browser, after the last child's work is sent and cleared. */
async function openChild(id, linked) {
  const mark = readMark();
  if (linked) {
    // A school account: this page shows the class's assignments and progress, and loads nothing into the browser.
    writeMark({ ...mark, viewing: id });
    return location.assign("/connect/learning/");
  }
  if (mark.learner !== id) {
    if (mark.learner) {
      const last = createSync({ learnerId: mark.learner });
      const sent = await last.flush();
      const left = last.pending();
      last.stop();
      if (!sent && left) return problem("offline");
      await clearStudentWork();
    } else {
      setGuestAside();
      await clearRecordings();
    }
    writeMark({ role: "family", id: me.id, learner: id, at: Date.now() });
    const next = createSync({ learnerId: id });
    await next.pull();
    next.stop();
  } else if (mark.viewing) writeMark({ ...mark, viewing: undefined });
  location.assign("/connect/learning/");
}
const after = async (result, words, focus = "#ch-title") => {
  if (!result.ok) return problem(result.error);
  if (result.cards) cards = result.cards;
  asking = null;
  if (await load()) draw();
  say(words);
  focusOn($(result.cards ? "#cards-title" : focus, app));
};

app.addEventListener("click", async (event) => {
  const data = event.target.closest("button")?.dataset;
  if (!data) return;
  if (data.open) await openChild(data.open, "linked" in data);
  if (data.reset)
    await after(
      await api("family/child", { learnerId: data.reset, action: "reset" }),
      t("New PIN ready.", "PIN nuevo listo."),
    );
  if (data.export) {
    const result = await api(`family/export?learnerId=${data.export}`);
    if (!result.ok) return problem(result.error);
    download("my-child-language-page.json", JSON.stringify(result, null, 2));
  }
  if (data.delete || "deleteNo" in data) {
    asking = data.delete ?? null;
    draw();
    const again = $(asking ? "[data-delete-no]" : "#ch-title", app);
    again?.closest("details")?.setAttribute("open", "");
    focusOn(again);
  }
  if (data.deleteYes) {
    if (readMark()?.learner === data.deleteYes) {
      await clearStudentWork();
      writeMark({ role: "family", id: me.id, at: Date.now() });
    }
    await after(
      await api("family/child", { learnerId: data.deleteYes, action: "delete" }),
      t("The profile and its work are deleted.", "El perfil y su trabajo se eliminaron."),
    );
  }
});
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const body = Object.fromEntries(new FormData(form));
  void sending(form, async () => {
    if (form.dataset.form === "child")
      await after(
        await api("family/children", {
          alias: body.alias,
          gradeBand: body.gradeBand,
          lang: body.lang,
          consent: body.agree === "on" ? home.consentVersion : "",
        }),
        t("Profile ready. Save the card.", "Perfil listo. Guarde la tarjeta."),
      );
    if (form.dataset.form === "link")
      await after(await api("family/link", { code: body.code }), t("Added.", "Agregado."));
    if (form.dataset.form === "join")
      await after(
        await api("family/join", { learnerId: form.dataset.child, code: body.code }),
        t("Asked. The teacher needs to say yes.", "Pedido enviado. El maestro debe aceptar."),
      );
  });
});

async function start() {
  const [config, account] = await Promise.all([api("config"), api("account")]);
  if (!account.ok || account.role !== "family") {
    app.innerHTML = signedOut(config.features);
    if (new URLSearchParams(location.search).get("auth") === "failed") problem("unavailable");
    return;
  }
  me = account;
  const mark = readMark();
  if (mark?.role !== "family" || mark.id !== me.id) {
    if (mark && mark.role !== "teacher") await clearStudentWork();
    writeMark({ role: "family", id: me.id, at: Date.now() });
    document.dispatchEvent(new CustomEvent("tlp:account"));
  }
  if (!(await load())) return;
  draw();
  onLanguage(draw);
}
void start();
