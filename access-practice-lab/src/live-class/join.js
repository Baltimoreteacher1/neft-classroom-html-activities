// The student's side of a live room. thelanguagepage.com/live opens this page (functions/_lib/language-page.js). Phone
// first: one thing on the screen at a time. It needs no account and no pilot link; without a room it does nothing.
//
// The only thing kept is a seat token in this tab (sessionStorage), so a reload or a lost connection comes back to the
// same name. Answers live in the room, not on the device.
import { feedback } from "../engage/feedback.js";
import { foxHTML } from "../engage/fox.js";
import { animate, pop } from "../engage/motion.js";
import { applyTokens } from "../engage/tokens.js";
import { i18nFor } from "../i18n.js";
import * as rec from "../recorder.js";
import { announce, BASE, ensureStylesheet, html, icon, raw, toHtml } from "../util.js";
import { isClassCode, normalizeCode } from "../../../shared/class-platform/contract.js";
import { connect } from "./net.js";
import { paintTimer, shape, TEAMS, timerHTML } from "./parts.js";

const SEAT = "accessPracticeLab:v1:liveSeat";
const CLIP_KEY = "live";
const CLIP_SECONDS = 20;
const CLIP_BYTES = 600 * 1024;
const LETTERS = "ABCDEFGH";
const ERRORS = {
  "alias-too-short": ["Use at least 2 letters.", "Usa al menos 2 letras."],
  "alias-too-long": ["Use a shorter nickname.", "Usa un apodo más corto."],
  "alias-contact": ["Do not use an email, a link or a phone number.", "No uses un correo, un enlace ni un teléfono."],
  "alias-characters": ["Use letters and numbers only.", "Usa solo letras y números."],
  "alias-too-many-words": ["Use one or two words.", "Usa una o dos palabras."],
  "alias-taken": ["Someone has that nickname. Try another one.", "Alguien ya tiene ese apodo. Prueba otro."],
  "alias-blocked": ["Pick a different nickname.", "Elige otro apodo."],
  full: ["This room is full. Tell your teacher.", "Esta sala está llena. Avisa a tu docente."],
  ended: ["This class is finished.", "Esta clase ya terminó."],
  closed: ["Too late for this one. The next question is coming.", "Ya no se puede con esta. Viene otra pregunta."],
  "clip-too-big": ["That recording is too long. Try a shorter one.", "Esa grabación es muy larga. Prueba una más corta."],
  "wall-full": ["The voice wall is full. Your voice still counts when you say it out loud.", "El mural de voces está lleno. También puedes decirlo en voz alta."],
};
let S = null;
let I = null;
let tick = 0;

const box = () => document.querySelector("[data-live-join]");
const readSeat = () => {
  try {
    const seat = JSON.parse(sessionStorage.getItem(SEAT) || "null");
    return seat?.code && seat.session ? seat : null;
  } catch {
    return null;
  }
};
const writeSeat = (seat) => {
  try {
    if (seat) sessionStorage.setItem(SEAT, JSON.stringify(seat));
    else sessionStorage.removeItem(SEAT);
  } catch {
    /* a reload will ask for the code again */
  }
};
const say = (code) => I.T(...(ERRORS[code] || ["That did not work. Try again.", "Eso no funcionó. Inténtalo otra vez."]));

function enter(code) {
  S.socket?.close();
  S.code = code;
  S.error = "";
  S.step = "wait";
  S.socket = connect({
    code,
    hello: () => ({ t: "join", session: readSeat()?.code === code ? readSeat().session : "", name: S.name }),
    onStatus(status) {
      if (!S) return;
      const was = S.status;
      S.status = status;
      if (status.startsWith("gone")) {
        const end = status.slice(5);
        S.view = null;
        if (end === "4404" && S.step === "wait") Object.assign(S, { step: "code", error: "no-room" });
        else S.step = end === "4410" ? "removed" : "ended";
        writeSeat(null);
        draw();
      } else if (was !== status) paintStatus();
    },
    onMessage(msg) {
      if (!S) return;
      if (msg.t === "need-name") Object.assign(S, { step: "name", error: "" });
      else if (msg.t === "join-error") Object.assign(S, { step: msg.error.startsWith("alias") ? "name" : "ended", error: msg.error });
      else if (msg.t === "joined") {
        writeSeat({ code, session: msg.session });
        S.step = "in";
        return;
      } else if (msg.t === "ended") Object.assign(S, { step: "ended", view: null, error: "" });
      else if (msg.t === "answer-error") Object.assign(S, { sending: false, error: msg.error });
      else if (msg.t === "state") return take(msg);
      else return;
      draw();
    },
  });
}

function take(view) {
  const before = S.view;
  S.view = view;
  S.skew = view.now - Date.now();
  const fresh = !before || before.phase !== view.phase || before.index !== view.index || before.item?.id !== view.item?.id;
  if (fresh && view.phase === "question") {
    Object.assign(S, { picked: Array.isArray(view.mine) ? view.mine : [], text: typeof view.mine === "string" ? view.mine : "", sending: false, error: "", editing: false });
    rec.clear(CLIP_KEY);
  }
  const answered = JSON.stringify(before?.mine) !== JSON.stringify(view.mine);
  if (!fresh && !answered && !S.sending && before.team === view.team) return paintClock();
  const sent = S.sending;
  S.sending = false;
  S.error = "";
  if (sent && view.phase === "question") S.editing = false;
  draw(fresh);
  if (sent && view.phase === "question") {
    announce(I.S("Answer sent.", "Respuesta enviada."), { toast: false });
    animate(box().querySelector(".lj-sent-mark"), [{ transform: "scale(0) rotate(-30deg)" }, { transform: "scale(1.2)", offset: 0.6 }, { transform: "none" }], { ease: "spring" });
  }
  if (fresh && view.phase === "revealed" && before) {
    const heard = view.right === true ? I.S("You found it!", "¡Lo encontraste!") : view.right === false ? I.S("Good try. Look at what to change.", "Buen intento. Mira qué cambiar.") : I.S("Your class shared its answers.", "Tu clase compartió sus respuestas.");
    feedback(view.right === true ? "correct" : view.right === false ? "incorrect" : "partial", { root: document.createElement("i"), target: box().querySelector(".lj-result"), I, say: `${heard} ${view.note || view.why || ""}` });
  }
}

// ── screens ──────────────────────────────────────────────────────────────────
const langHTML = () =>
  html`<div class="lj-lang" role="group" aria-label="${I.S("Language", "Idioma")}">${[["en", "EN", "English"], ["es", "ES", "Español"], ["bi", "EN+ES", "English and Español"]].map(([id, short, name]) => html`<button type="button" data-lang-mode="${id}" aria-pressed="${String(I.mode === id)}" aria-label="${short}, ${name}">${short}</button>`)}</div>`;

const errorHTML = (id) => (S.error ? html`<p class="lj-error" id="${id}" role="alert">${S.error === "no-room" ? I.T("We can't find that room. Check the code on the big screen.", "No encontramos esa sala. Revisa el código en la pantalla grande.") : say(S.error)}</p>` : "");

function codeHTML() {
  return html`<form class="lj-form" data-lj-code-form novalidate>${foxHTML("idle")}<h1 tabindex="-1">${I.T("Join your class", "Entra a tu clase")}</h1>
    <label for="ljCode">${I.T("Type the code on the big screen", "Escribe el código de la pantalla grande")}</label>
    <input id="ljCode" class="lj-code" data-lj-code data-nsr-ignore value="${S.code}" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" aria-describedby="ljErr" ${S.error ? raw('aria-invalid="true"') : ""} />
    ${errorHTML("ljErr")}<button class="lj-go">${I.T("Join", "Entrar")}${icon("arrow-right")}</button></form>`;
}

function nameHTML() {
  return html`<form class="lj-form" data-lj-name-form novalidate>${foxHTML("listening")}<h1 tabindex="-1">${I.T("Pick a nickname", "Elige un apodo")}</h1>
    <label for="ljName">${I.T("Your class will see it. Do not use your full name.", "Tu clase lo verá. No uses tu nombre completo.")}</label>
    <input id="ljName" data-lj-name data-nsr-ignore value="${S.name}" maxlength="20" autocomplete="off" spellcheck="false" aria-describedby="ljErr" ${S.error ? raw('aria-invalid="true"') : ""} />
    ${errorHTML("ljErr")}<button class="lj-go">${I.T("Go in", "Entrar")}${icon("arrow-right")}</button></form>`;
}

const teamHTML = (team) => (team ? html`<p class="lj-team">${shape(team)}${I.T("Your team:", "Tu equipo:")} <b>${I.T(...TEAMS[team].name)}</b></p>` : "");
const lobbyHTML = () =>
  html`<div class="lj-mid">${foxHTML("cheer")}<h1 tabindex="-1">${I.T("You are in!", "¡Ya estás dentro!")}</h1><p>${I.T("On the big screen, you are", "En la pantalla grande, te llamas")}</p><p class="lj-me" lang="en">${S.view.name}</p>${teamHTML(S.view.team)}<p>${I.T("Look at the big screen. Your teacher will start soon.", "Mira la pantalla grande. Tu docente va a empezar pronto.")}</p></div>`;

const extraHTML = (q) =>
  html`${q.picture ? html`<img class="lj-picture" src="${BASE}/${q.picture.src}" alt="${q.picture.alt}" />` : ""}${q.passage ? html`<details class="lj-passage" open><summary>${I.T("Read", "Lee")}</summary><div>${q.passage.map((p) => html`<p>${p}</p>`)}</div></details>` : ""}${q.listen ? html`<p class="lj-listen">${icon("listening")}${I.T("Listen to the big screen.", "Escucha la pantalla grande.")}</p>` : ""}`;

function pickHTML(q) {
  const list = q.options || q.sentences;
  const type = q.pick > 1 ? "checkbox" : "radio";
  return html`<fieldset class="lj-picks ${q.sentences ? "is-sentences" : ""}"><legend>${q.pick > 1 ? I.T(`Choose ${q.pick}.`, `Elige ${q.pick}.`) : q.sentences ? I.T("Tap one sentence.", "Toca una oración.") : I.T("Choose one.", "Elige una.")}</legend>
    ${list.map((o, i) => html`<label class="lj-pick"><input type="${type}" name="ljPick" value="${o.id}" data-lj-pick data-nsr-ignore ${S.picked.includes(o.id) ? raw("checked") : ""} /><b aria-hidden="true">${q.sentences ? i + 1 : LETTERS[i]}</b><span lang="en">${o.text}</span>${o.visual ? html`<i aria-hidden="true">${o.visual}</i>` : ""}</label>`)}</fieldset>`;
}

const framesHTML = (q) => (q.frames?.length ? html`<ul class="lj-frames" aria-label="${I.S("Sentence starters", "Comienzos de oración")}">${q.frames.map((f) => html`<li lang="en">${f}</li>`)}</ul>` : "");
const textHTML = (q) =>
  html`${framesHTML(q)}<label class="lj-label" for="ljText">${I.T("Write one or two sentences.", "Escribe una o dos oraciones.")}</label><textarea id="ljText" data-lj-text data-nsr-ignore rows="4" maxlength="280">${S.text}</textarea>`;

function speakHTML(q) {
  const recording = rec.isRecording(CLIP_KEY);
  const takes = rec.takesFor(CLIP_KEY);
  const clip = takes[takes.length - 1];
  return html`${framesHTML(q)}<div class="lj-speak"><button type="button" class="lj-mic ${recording ? "is-on" : ""}" data-lj-mic>${icon(recording ? "stop" : "mic")}<span>${recording ? I.T("Stop", "Parar") : clip ? I.T("Record again", "Grabar otra vez") : I.T("Record", "Grabar")}</span></button>
    <p data-lj-clock role="status">${recording ? I.T("Recording. You have 20 seconds.", "Grabando. Tienes 20 segundos.") : clip ? "" : I.T("Say your answer. You have 20 seconds.", "Di tu respuesta. Tienes 20 segundos.")}</p>
    ${clip && !recording ? html`<audio controls src="${clip.url}" aria-label="${I.S("Your recording", "Tu grabación")}"></audio>` : ""}
    <p class="lj-note">${I.T("Your teacher can play your voice for the class, without your name. It is deleted when the next question opens.", "Tu docente puede poner tu voz para la clase, sin tu nombre. Se borra cuando empieza la siguiente pregunta.")}</p></div>`;
}

const ready = () => {
  const q = S.view.item;
  if (q.kind === "text") return S.text.trim().length > 0;
  if (q.kind === "speak") return rec.takesFor(CLIP_KEY).length > 0 && !rec.isRecording(CLIP_KEY);
  return S.picked.length === q.pick;
};

function questionHTML() {
  const q = S.view.item;
  const sent = S.view.mine !== null && !S.editing;
  const head = html`<p class="lj-n">${I.T(`Question ${S.view.index + 1} of ${S.view.of}`, `Pregunta ${S.view.index + 1} de ${S.view.of}`)}</p><h1 tabindex="-1" lang="en">${q.prompt}</h1>
    <button type="button" class="lj-hear" data-say="${q.prompt}">${icon("volume")}${I.T("Hear the question", "Escuchar la pregunta")}</button>${timerHTML("lj-timer")}`;
  if (sent)
    return html`<div class="lj-ask">${head}<div class="lj-sent">${raw('<svg class="lj-sent-mark" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="m14 25 7 7 14-16"/></svg>')}<h2>${I.T("Answer sent", "Respuesta enviada")}</h2><p>${I.T("Look at the big screen. Your class is making a picture in the sky.", "Mira la pantalla grande. Tu clase está formando un dibujo en el cielo.")}</p><button type="button" data-lj-edit>${I.T("Change my answer", "Cambiar mi respuesta")}</button></div></div>`;
  return html`<form class="lj-ask" data-lj-answer>${head}${extraHTML(q)}${q.kind === "text" ? textHTML(q) : q.kind === "speak" ? speakHTML(q) : pickHTML(q)}${errorHTML("ljErr")}
    <button class="lj-go" data-lj-send ${ready() && !S.sending ? "" : raw("disabled")}>${S.sending ? I.T("Sending…", "Enviando…") : I.T("Send my answer", "Enviar mi respuesta")}</button></form>`;
}

function resultHTML() {
  const v = S.view;
  const q = v.item;
  const list = q.options || q.sentences || [];
  const texts = (ids) => list.filter((o) => ids.includes(o.id)).map((o) => html`<li lang="en">${o.text}</li>`);
  const pose = v.right === true ? "cheer" : v.right === false ? "encourage" : "listening";
  const line = v.right === true ? I.S("You found it!", "¡Lo encontraste!") : v.right === false ? I.S("Good try!", "¡Buen intento!") : v.mine === null ? I.S("Join in on the next one.", "Participa en la siguiente.") : I.S("Thank you for sharing.", "Gracias por compartir.");
  return html`<div class="lj-ask"><p class="lj-n">${I.T(`Question ${v.index + 1} of ${v.of}`, `Pregunta ${v.index + 1} de ${v.of}`)}</p>
    <div class="lj-result is-${v.right === true ? "right" : "look"}">${foxHTML(pose, line)}${v.note ? html`<p lang="en">${v.note}</p>` : ""}</div>
    <h1 tabindex="-1" lang="en">${q.prompt}</h1>
    ${v.answer ? html`<div class="lj-key"><h2>${icon("check")}${I.T(q.sentences ? "The evidence" : "The answer", q.sentences ? "La evidencia" : "La respuesta")}</h2><ul>${texts(v.answer)}</ul>${v.why ? html`<p lang="en">${v.why}</p>` : ""}</div>` : ""}
    ${v.right === false ? html`<div class="lj-mine"><h2>${I.T("You chose", "Elegiste")}</h2><ul>${texts(v.mine)}</ul></div>` : typeof v.mine === "string" ? html`<div class="lj-mine"><h2>${I.T("You wrote", "Escribiste")}</h2><p lang="en">${v.mine}</p></div>` : ""}
    ${v.script ? html`<details class="lj-passage"><summary>${I.T("Read what you heard", "Lee lo que escuchaste")}</summary><div><p lang="en">${v.script}</p></div></details>` : ""}
    <p class="lj-wait">${I.T("The next question will open here.", "La siguiente pregunta se abrirá aquí.")}</p></div>`;
}

function endHTML() {
  const removed = S.step === "removed";
  return html`<div class="lj-mid">${foxHTML(removed ? "idle" : "cheer")}<h1 tabindex="-1">${removed ? I.T("You left the room", "Saliste de la sala") : S.error === "full" ? say("full") : I.T("Class is finished. Good work!", "La clase terminó. ¡Buen trabajo!")}</h1>
    <p>${removed ? I.T("Talk to your teacher if you want to come back.", "Habla con tu docente si quieres volver.") : I.T("Your name and answers were deleted from the room.", "Tu nombre y tus respuestas se borraron de la sala.")}</p>
    <p><a class="lj-go" href="${BASE}/students">${I.T("Keep practicing", "Seguir practicando")}${icon("arrow-right")}</a></p><p><button type="button" data-lj-again>${I.T("Join another class", "Entrar a otra clase")}</button></p></div>`;
}

function screen() {
  if (S.step === "code") return codeHTML();
  if (S.step === "name") return nameHTML();
  if (S.step === "ended" || S.step === "removed") return endHTML();
  if (!S.view) return html`<p class="lj-mid" role="status">${I.T("Finding your class…", "Buscando tu clase…")}</p>`;
  if (S.view.phase === "lobby") return lobbyHTML();
  return S.view.phase === "revealed" ? resultHTML() : questionHTML();
}

function draw(fresh = true) {
  const el = box();
  if (!el) return;
  const name = S.view?.name && S.step === "in" ? S.view : null;
  const key = document.activeElement?.id;
  const value = document.activeElement?.matches?.("[data-lj-pick]") ? document.activeElement.value : "";
  el.innerHTML = toHtml(html`<div class="lj-top">${name && S.view.phase !== "lobby" ? html`<p class="lj-chip">${name.team ? shape(name.team) : ""}<span lang="en">${name.name}</span></p>` : html`<p></p>`}${langHTML()}</div><p class="lj-status" data-lj-status role="status" hidden></p>${screen()}`);
  el.dataset.step = S.step === "in" ? S.view?.phase || "wait" : S.step;
  paintStatus();
  paintClock();
  const back = !fresh && (value ? el.querySelector(`[data-lj-pick][value="${CSS.escape(value)}"]`) : key && document.getElementById(key));
  const field = el.querySelector("#ljCode, #ljName");
  ((S.error && field) || back || (S.step === "name" && field) || el.querySelector("h1"))?.focus({ preventScroll: true });
  if (fresh) {
    scrollTo(0, 0);
    animate(el.lastElementChild, [{ transform: "translateY(16px)", opacity: 0 }, { transform: "none", opacity: 1 }], { time: "slide" });
  }
}

function paintStatus() {
  const el = box()?.querySelector("[data-lj-status]");
  if (!el) return;
  const lost = S.status === "lost";
  el.hidden = !lost;
  const text = lost ? I.S("Connection lost. Coming back…", "Se perdió la conexión. Volviendo…") : "";
  if (el.textContent !== text) el.textContent = text;
}
const paintClock = () => S?.view && paintTimer(box(), S.view.timer, Date.now() + (S.skew || 0));

function refreshSend() {
  const button = box().querySelector("[data-lj-send]");
  if (button) button.disabled = !ready() || S.sending;
}

async function toggleMic(ctx) {
  if (rec.isRecording(CLIP_KEY)) return rec.stop();
  rec.clear(CLIP_KEY);
  S.error = "";
  const from = S.view.item.id;
  try {
    await rec.start(CLIP_KEY, {
      maxSeconds: CLIP_SECONDS,
      onLevel: (level, seconds) => {
        const mic = box()?.querySelector("[data-lj-mic]");
        mic?.style.setProperty("--lvl", level.toFixed(2));
        mic?.style.setProperty("--done", String(Math.min(1, seconds / CLIP_SECONDS)));
      },
      onStop: () => {
        if (S?.view?.item?.id !== from || S.view.phase !== "question") return;
        draw(false);
        announce(I.S("Recording finished. Listen, then send it.", "Grabación lista. Escúchala y envíala."), { toast: false });
        box().querySelector("[data-lj-send]")?.focus({ preventScroll: true });
      },
    });
    draw(false);
    box().querySelector("[data-lj-mic]")?.focus({ preventScroll: true });
  } catch {
    announce(i18nFor(ctx).S("The microphone is off. Allow it in your browser, or say your answer out loud.", "El micrófono está apagado. Permítelo en tu navegador o di tu respuesta en voz alta."));
  }
}

async function sendAnswer() {
  const q = S.view.item;
  if (!ready() || S.sending) return;
  S.sending = true;
  S.error = "";
  refreshSend();
  let went;
  if (q.kind === "speak") {
    const clip = rec.takesFor(CLIP_KEY).at(-1);
    if (clip.blob.size > CLIP_BYTES) {
      Object.assign(S, { sending: false, error: "clip-too-big" });
      return draw(false);
    }
    went = S.socket.sendClip({ item: q.id, type: clip.blob.type.replace(/\s/g, ""), seconds: clip.seconds }, await clip.blob.arrayBuffer());
  } else went = S.socket.send({ t: "answer", item: q.id, value: q.kind === "text" ? S.text : S.picked });
  if (went) return;
  S.sending = false;
  refreshSend();
  announce(I.S("You are not connected right now. Try again in a moment.", "Ahora no tienes conexión. Inténtalo en un momento."));
}

function onSubmit(e) {
  const form = e.target;
  if (!box()?.contains(form)) return;
  e.preventDefault();
  if (form.matches("[data-lj-code-form]")) {
    const code = normalizeCode(S.code);
    if (isClassCode(code)) enter(code);
    else S.error = "no-room";
    draw(false);
  } else if (form.matches("[data-lj-name-form]")) {
    S.error = "";
    S.socket.send({ t: "join", name: S.name });
  } else void sendAnswer();
}

// ── view contract (src/main.js) ──────────────────────────────────────────────
export async function render(ctx) {
  applyTokens();
  await Promise.all([ensureStylesheet("live-class.css"), ensureStylesheet("engage.css")]);
  I = i18nFor(ctx);
  if (!S) {
    const asked = normalizeCode(new URLSearchParams(location.search).get("code") || "");
    S = { step: "code", code: asked, name: "", error: "", status: "", view: null, picked: [], text: "", sending: false, editing: false, socket: null };
    if (isClassCode(asked)) enter(asked);
    else if (readSeat()) enter(readSeat().code);
  }
  return { title: I.S("Join your class", "Entra a tu clase"), chrome: "stage", html: html`<section class="lj" data-live-join></section>` };
}

export function mount() {
  document.documentElement.classList.add("lj-on");
  document.removeEventListener("submit", onSubmit);
  document.addEventListener("submit", onSubmit);
  draw();
  clearInterval(tick);
  tick = setInterval(paintClock, 250);
}

export function onInput(e) {
  if (e.target.matches("[data-lj-code]")) S.code = e.target.value.toUpperCase();
  else if (e.target.matches("[data-lj-name]")) S.name = e.target.value;
  else if (e.target.matches("[data-lj-text]")) {
    S.text = e.target.value;
    refreshSend();
  }
}

export function onChange(e) {
  if (!e.target.matches("[data-lj-pick]")) return;
  S.picked = [...box().querySelectorAll("[data-lj-pick]:checked")].map((i) => i.value);
  const q = S.view.item;
  if (S.picked.length > q.pick) {
    e.target.checked = false;
    S.picked = S.picked.filter((v) => v !== e.target.value);
    announce(I.S(`Choose ${q.pick}. Take one off first.`, `Elige ${q.pick}. Primero quita una.`));
  } else void pop(e.target.closest("label"));
  refreshSend();
}

export function onClick(e, ctx) {
  if (e.target.closest("[data-lj-mic]")) void toggleMic(ctx);
  else if (e.target.closest("[data-lj-edit]")) {
    S.editing = true;
    draw(false);
  } else if (e.target.closest("[data-lj-again]")) {
    Object.assign(S, { step: "code", code: "", error: "", name: "" });
    if (location.search) history.replaceState(history.state, "", location.pathname);
    draw();
  } else return false;
  return true;
}

export function unmount() {
  clearInterval(tick);
  document.removeEventListener("submit", onSubmit);
  document.documentElement.classList.remove("lj-on");
  rec.clear(CLIP_KEY);
  S?.socket?.close();
  S = null;
}
