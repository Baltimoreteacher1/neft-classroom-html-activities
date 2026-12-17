// /access-practice-lab/live-class/present: the projected screen. A dark stage that covers the lab, driven by the room.
//
// The room answers with the whole state after every change; this file keeps the last one in S.view and paints it. A new
// question or phase redraws the board. Everything else (answers in, names, the timer) changes in place, so nothing
// flickers and the teacher's focus stays where it is.
//
// The class sees one shared result. No score is shown unless the teacher turns on teams for this session, and no result
// ever carries a student's name.
import { animate, motionOK } from "../engage/motion.js";
import { playSound, setSound, soundLabel, soundOn } from "../engage/sound.js";
import { applyTokens, TOKENS } from "../engage/tokens.js";
import { foxHTML } from "../engage/fox.js";
import { i18nFor } from "../i18n.js";
import { speakDialogue, stop as stopSpeech } from "../speech.js";
import { announce, BASE, ensureStylesheet, html, icon, raw, toHtml } from "../util.js";
import { qrSvg } from "../../../shared/qr/qr-code.mjs";
import { readHost, saveHost } from "./draft.js";
import { connect } from "./net.js";
import { lightSky, litStars, paintTimer, shape, skySVG, TEAMS, timerHTML } from "./parts.js";
import { nextPractice } from "./sources.js";

const PUBLIC_HOST = "thelanguagepage.com";
const LETTERS = "ABCDEFGH";
let S = null;
let I = null;
let tick = 0;

const local = () => /^(localhost|127\.|\[::1\])/.test(location.hostname);
const joinUrl = (code) => `${local() ? location.origin : `https://${PUBLIC_HOST}`}/live?code=${code}`;
const root = () => document.querySelector("[data-live-stage]");
const $ = (sel) => root()?.querySelector(sel);
const item = () => S.setup?.items[S.view?.index];
const last = () => S.view.index >= S.setup.items.length - 1;

function connectRoom(host) {
  S.socket = connect({
    code: host.code,
    hello: () => ({ t: "host", token: host.token }),
    onStatus(status) {
      S.status = status;
      if (status.startsWith("gone") && !S.summary) {
        saveHost(null);
        S.gone = true;
        draw();
      }
      paintStatus();
    },
    onMessage(msg) {
      if (msg.t === "setup") S.setup = msg;
      else if (msg.t === "ended") void finish(msg.summary);
      else if (msg.t === "clip-gone") announce(I.S("That voice is gone. The room restarted.", "Esa voz ya no está. La sala se reinició."));
      else if (msg.t === "state") {
        const before = S.view;
        S.view = msg;
        S.skew = msg.now - Date.now();
        if (!before || before.phase !== msg.phase || before.index !== msg.index || before.teams.length !== msg.teams.length) draw(before);
        else paint(before);
      }
    },
    onClip(head, bytes) {
      S.clips.set(head.id, URL.createObjectURL(new Blob([bytes], { type: head.type })));
      play(head.id);
    },
  });
}

async function finish(summary) {
  saveHost(null);
  S.summary = summary;
  S.next = [];
  draw();
  S.next = await nextPractice(summary.rows, S.setup.items).catch((err) => (console.error("[live] next practice", err), []));
  if (S?.summary) draw();
}

// ── pieces ───────────────────────────────────────────────────────────────────
const codeHTML = (code) => html`<p class="lv-code"><span class="visually-hidden">${I.S("Join code", "Código para entrar")}: ${[...code].join(" ")}</span>${[...code].map((c) => html`<b aria-hidden="true">${c}</b>`)}</p>`;

function nameHTML(p) {
  return html`<li class="lv-name ${p.on ? "" : "is-off"}" data-name="${p.id}">${p.team ? shape(p.team) : ""}<span>${p.name}</span></li>`;
}

function lobbyHTML() {
  const { code } = S.setup;
  return html`<div class="lv-lobby"><div class="lv-join">
      <h1 tabindex="-1">${I.T("Join the class", "Entra a la clase")}</h1>
      <p class="lv-url"><span>${I.T("Go to", "Entra en")}</span> <b translate="no">${PUBLIC_HOST}/live</b></p>
      ${codeHTML(code)}
      <div class="lv-qr">${raw(qrSvg(joinUrl(code), { px: 200, label: I.S("QR code that opens the join page", "Código QR que abre la página para entrar") }))}<p>${I.T("Or scan this with a camera.", "O escanéalo con una cámara.")}</p></div>
    </div>
    <div class="lv-sky lv-sky-lobby" data-sky>${raw(skySVG())}
      <p class="lv-in"><b data-people>0</b> ${I.T("in the room", "en la sala")}</p>
      <ul class="lv-names-list" data-names aria-label="${I.S("Who is in the room", "Quién está en la sala")}"></ul></div></div>`;
}

const passageHTML = (q) => (q.passage ? html`<div class="lv-passage" tabindex="0" role="group" aria-label="${I.S("Text to read", "Texto para leer")}">${q.passage.map((p) => html`<p>${p}</p>`)}</div>` : "");
const pictureHTML = (q) => (q.picture ? html`<img class="lv-picture" src="${BASE}/${q.picture.src}" alt="${q.picture.alt}" />` : "");

function scriptHTML(q, shown) {
  if (!q.script) return "";
  return html`<div class="lv-script"><button type="button" class="lv-big" data-stage="say">${icon("play")} <span>${I.T("Play the audio", "Reproducir el audio")}</span></button>
    ${shown ? html`<details><summary>${I.T("Show the words", "Mostrar las palabras")}</summary><p>${q.script}</p></details>` : html`<p>${I.T("Listen. The words stay hidden until the reveal.", "Escuchen. Las palabras quedan ocultas hasta mostrar el resultado.")}</p>`}</div>`;
}

function choicesHTML(q, shown) {
  const counts = S.view.counts || {};
  const total = S.view.answered || 0;
  const keys = [].concat(q.answer);
  return html`<ol class="lv-bars ${shown ? "is-shown" : ""}">${q.options.map((o, i) => {
    const n = counts[o.id] || 0;
    const share = total ? Math.round((100 * n) / total) : 0;
    const key = shown && keys.includes(o.id);
    return html`<li class="lv-bar ${key ? "is-key" : ""}">${shown ? html`<i class="lv-fill" data-fill="${share}" style="--share:${share}%" aria-hidden="true"></i>` : ""}
      <b class="lv-letter" aria-hidden="true">${key ? icon("check") : LETTERS[i]}</b><span class="lv-bar-text">${o.text}${o.visual ? html` <span aria-hidden="true">${o.visual}</span>` : ""}${key ? html` <em>${I.T("Answer", "Respuesta")}</em>` : ""}</span>
      ${shown ? html`<span class="lv-bar-n"><b>${n}</b><span class="visually-hidden"> ${I.S(n === 1 ? "student" : "students", n === 1 ? "estudiante" : "estudiantes")}</span></span>` : ""}</li>`;
  })}</ol>`;
}

// Heat in five steps. The count is printed on every sentence, so the shade never carries the result alone.
const heat = (n, most) => (n ? Math.max(1, Math.ceil((4 * n) / most)) : 0);
function sentencesHTML(q, shown) {
  const counts = S.view.counts || {};
  const most = Math.max(1, ...Object.values(counts));
  const keys = [].concat(q.answer);
  return html`<ol class="lv-heat">${q.sentences.map((s) => {
    const n = counts[s.id] || 0;
    const key = shown && keys.includes(s.id);
    return html`<li class="${shown ? `h${heat(n, most)}` : ""} ${key ? "is-key" : ""}">${key ? html`<b class="lv-key">${icon("check")} ${I.T("Evidence", "Evidencia")}</b> ` : ""}<span>${s.text}</span>${shown ? html` <b class="lv-heat-n">${n}<span class="visually-hidden"> ${I.S("chose this", "eligieron esta")}</span></b>` : ""}</li>`;
  })}</ol>${shown ? html`<p class="lv-legend"><span>${I.T("No one", "Nadie")}</span>${[0, 1, 2, 3, 4].map((h) => html`<i class="h${h}" aria-hidden="true"></i>`)}<span>${I.T("Most of the class", "La mayoría de la clase")}</span><span>${I.T("The number shows how many chose each sentence.", "El número dice cuántos eligieron cada oración.")}</span></p>` : ""}`;
}

function cloudHTML() {
  const words = S.view.cloud || [];
  const most = words[0]?.[1] || 1;
  // Alternate around the biggest word so the cloud has a middle, as a cloud should.
  const around = [];
  words.forEach((w, i) => (i % 2 ? around.unshift(w) : around.push(w)));
  return html`<div class="lv-cloud-wrap"><ul class="lv-cloud" aria-label="${I.S("Words the class used. Press a word to hide it.", "Palabras que usó la clase. Pulse una palabra para ocultarla.")}">${around.map(([w, n], i) => html`<li><button type="button" data-hide-word="${w}" class="c${i % 4}" style="--size:${(0.42 + 0.58 * (n / most)).toFixed(2)}" aria-label="${I.S(`${w}, ${n}. Hide this word`, `${w}, ${n}. Ocultar esta palabra`)}">${w}</button></li>`)}</ul>
    ${words.length ? "" : html`<p class="lv-empty">${I.T("No words to show yet.", "Todavía no hay palabras para mostrar.")}</p>`}
    <details class="lv-texts" ${S.texts ? raw("open") : ""}><summary>${I.T("Read the answers, without names", "Leer las respuestas, sin nombres")}</summary><ul>${(S.view.texts || []).map((t) => html`<li><span>${t.text}</span><button type="button" data-hide-answer="${t.id}">${I.T("Hide", "Ocultar")}</button></li>`)}</ul></details></div>`;
}

const WAVE = [5, 11, 17, 9, 20, 14, 7, 16, 10, 5];
function wallHTML(shown) {
  const clips = S.view.clips || [];
  return html`<ul class="lv-wall">${clips.map((id, i) => html`<li class="lv-tile" data-clip="${id}"><button type="button" data-play="${id}" ${shown ? "" : raw("disabled")}><svg viewBox="0 0 80 24" aria-hidden="true">${raw(WAVE.map((_, k) => { const h = WAVE[(k + i * 3) % WAVE.length]; return `<rect x="${k * 8}" y="${12 - h / 2}" width="4" height="${h}" rx="2"/>`; }).join(""))}</svg><span>${I.T(`Voice ${i + 1}`, `Voz ${i + 1}`)}</span></button>
    ${shown ? html`<button type="button" class="lv-tile-hide" data-hide-answer="${id}" aria-label="${I.S(`Hide voice ${i + 1}`, `Ocultar la voz ${i + 1}`)}">${icon("close")}</button>` : ""}</li>`)}</ul>
    ${clips.length ? "" : html`<p class="lv-empty">${I.T("Voices will land here.", "Las voces aparecerán aquí.")}</p>`}`;
}

function askHTML() {
  const q = item();
  const shown = S.view.phase === "revealed";
  const answers = q.options ? choicesHTML(q, shown) : q.sentences ? sentencesHTML(q, shown) : q.kind === "text" ? (shown ? cloudHTML() : "") : wallHTML(shown);
  const extra = q.passage || q.picture;
  return html`<div class="lv-ask is-${q.kind} ${shown ? "is-revealed" : ""} ${extra ? "has-extra" : ""}">
    <div class="lv-q"><h1 tabindex="-1">${q.prompt}</h1>${scriptHTML(q, shown)}</div>
    ${extra ? html`<div class="lv-extra">${pictureHTML(q)}${passageHTML(q)}</div>` : ""}
    <div class="lv-answers">${answers}${!shown && q.frames && ["text", "speak"].includes(q.kind) ? html`<ul class="lv-frames" aria-label="${I.S("Sentence starters", "Comienzos de oración")}">${q.frames.map((f) => html`<li>${f}</li>`)}</ul>` : ""}</div>
    <aside class="lv-sky" data-sky>${raw(skySVG())}<p class="lv-in"><b data-answered>0</b> <span>${I.T("of", "de")}</span> <b data-people>0</b> <span>${I.T("answers in", "respuestas")}</span></p>${timerHTML()}</aside>
    ${shown && q.why ? html`<p class="lv-why">${icon("bulb")}<span>${q.why}</span></p>` : ""}</div>`;
}

function teamsHTML() {
  if (!S.view?.teams.length || S.view.phase === "lobby") return "";
  const most = Math.max(100, ...S.view.teams.map((t) => t.total));
  return html`<ul class="lv-teams" aria-label="${I.S("Teams. Points are the share of the team that answered right.", "Equipos. Los puntos son la parte del equipo que acertó.")}">${S.view.teams.map((t) => html`<li>${shape(t.id)}<span>${I.T(...TEAMS[t.id].name)}</span><i aria-hidden="true"><i class="lv-team-fill-${t.id}" data-total="${t.total}" style="inline-size:${Math.round((100 * t.total) / most)}%"></i></i><b data-team-total="${t.id}">${t.total}</b></li>`)}</ul>`;
}

function controlsHTML() {
  const p = S.view.phase;
  const n = S.view.index + 1;
  const main = p === "lobby" ? ["start", "play", I.T("Start", "Empezar")] : p === "question" ? ["reveal", "sparkle", I.T("Reveal", "Mostrar")] : last() ? ["finish", "flag", I.T("Finish", "Terminar")] : ["next", "arrow-right", I.T("Next question", "Siguiente pregunta")];
  const btn = (act, ic, label, more = "") => html`<button type="button" data-stage="${act}" ${raw(more)}>${icon(ic)}<span>${label}</span></button>`;
  return html`<div class="lv-controls" role="toolbar" aria-label="${I.S("Presenter controls", "Controles de presentación")}">
    <p class="lv-place">${p === "lobby" ? I.T(`${S.setup.items.length} questions`, `${S.setup.items.length} preguntas`) : html`${n} / ${S.setup.items.length}`} <span class="lv-code-small" translate="no">${PUBLIC_HOST}/live <b>${S.setup.code}</b></span><span data-status role="status"></span></p>
    <div class="lv-tools">${p === "question" ? html`<label class="lv-timer-pick">${icon("clock")}<span class="visually-hidden">${I.T("Timer", "Temporizador")}</span><select data-timer-pick data-nsr-ignore><option value="0">${I.S("No timer", "Sin temporizador")}</option><option value="30">0:30</option><option value="60">1:00</option><option value="120">2:00</option><option value="180">3:00</option></select></label>` : ""}
      ${btn("people", "user", I.T("People", "Personas"), `aria-expanded="${String(S.panel === "people")}"`)}${btn("more", "settings", I.T("Options", "Opciones"), `aria-expanded="${String(S.panel === "more")}"`)}${btn("full", "external", I.T("Full screen", "Pantalla completa"), 'aria-keyshortcuts="F"')}
    </div><button type="button" class="lv-main" data-stage="${main[0]}" aria-keyshortcuts="${p === "question" ? "R Space" : "Space"}">${main[2]}${icon(main[1])}</button></div>`;
}

function panelHTML() {
  if (!S.panel) return "";
  const close = html`<button type="button" class="lv-close" data-stage="close" aria-label="${I.S("Close", "Cerrar")}">${icon("close")}</button>`;
  if (S.panel === "people")
    return html`<section class="lv-panel" aria-labelledby="lvPanelH"><h2 id="lvPanelH" tabindex="-1">${I.T("In the room", "En la sala")}</h2>${close}
      ${S.view.people.length ? html`<ul class="lv-people">${S.view.people.map((p) => html`<li>${p.team ? shape(p.team) : ""}<span>${p.name}${p.on ? "" : html` <small>${I.T("(not connected)", "(sin conexión)")}</small>`}</span><button type="button" data-remove="${p.id}" aria-label="${I.S(`Remove ${p.name}`, `Sacar a ${p.name}`)}">${I.T("Remove", "Sacar")}</button></li>`)}</ul>` : html`<p>${I.T("No one has joined yet.", "Todavía no entra nadie.")}</p>`}</section>`;
  if (S.panel === "end")
    return html`<section class="lv-panel" aria-labelledby="lvPanelH"><h2 id="lvPanelH" tabindex="-1">${I.T("End the session?", "¿Terminar la sesión?")}</h2>${close}
      <p>${I.T("You will see a class summary. Names, answers and voices are deleted now, and the code stops working.", "Verá un resumen de la clase. Los nombres, las respuestas y las voces se borran ahora, y el código deja de funcionar.")}</p><p class="lv-panel-go"><button type="button" class="lv-main" data-stage="end-yes">${I.T("End and see the summary", "Terminar y ver el resumen")}</button></p></section>`;
  const count = S.view.teams.length;
  return html`<section class="lv-panel" aria-labelledby="lvPanelH"><h2 id="lvPanelH" tabindex="-1">${I.T("Options for this session", "Opciones de esta sesión")}</h2>${close}
    <label>${I.T("Teams", "Equipos")}<select data-teams data-nsr-ignore>${[0, 2, 3, 4].map((n) => html`<option value="${n}" ${n === count ? raw("selected") : ""}>${n ? I.S(`${n} teams`, `${n} equipos`) : I.S("Off: the class works together", "No: la clase trabaja junta")}</option>`)}</select></label>
    <p>${I.T("Team points are the share of the team that answered right, so a small team and a big team have the same chance. Changing teams starts the points again.", "Los puntos son la parte del equipo que acertó: un equipo pequeño y uno grande tienen la misma oportunidad. Si cambia los equipos, los puntos empiezan de nuevo.")}</p>
    <button type="button" class="lv-line" data-stage="sound" aria-pressed="${String(soundOn())}">${icon("volume")}<span>${soundLabel(I)}</span></button>
    <p>${I.T("Keys: Space for the next step, R to reveal, F for full screen.", "Teclas: Espacio para seguir, R para mostrar, F para pantalla completa.")}</p>
    <button type="button" class="lv-line" data-stage="finish">${icon("flag")}<span>${I.T("End the session", "Terminar la sesión")}</span></button></section>`;
}

function summaryHTML() {
  const { rows, people, title } = S.summary;
  const asked = rows.filter((r) => r.asked);
  return html`<div class="lv-summary"><header><div>${foxHTML("cheer")}</div><div><h1 tabindex="-1">${title || I.T("Class summary", "Resumen de la clase")}</h1><p>${I.T(`${people} students, ${asked.length} questions. Class totals only.`, `${people} estudiantes, ${asked.length} preguntas. Solo totales de la clase.`)}</p></div>
      <p class="lv-summary-do no-print"><button type="button" class="lv-main" data-stage="print">${icon("print")}${I.T("Print", "Imprimir")}</button><a href="${BASE}/live-class">${I.T("Close the summary", "Cerrar el resumen")}</a></p></header>
    <p class="lv-gone no-print">${I.T("The room is closed and its data is deleted. This page is the only copy. Print it if you want to keep it.", "La sala está cerrada y sus datos se borraron. Esta página es la única copia. Imprímala si quiere guardarla.")}</p>
    <ol class="lv-rows">${asked.map((r) => html`<li><p class="lv-row-q">${r.prompt}</p>${r.percent === undefined ? html`<p>${I.T(`${r.answered} shared an answer.`, `${r.answered} compartieron una respuesta.`)}</p>` : html`<p class="lv-row-bar"><i aria-hidden="true"><i style="inline-size:${r.percent}%"></i></i><b>${I.T(`${r.percent}% right`, `${r.percent}% acertó`)}</b></p>${r.miss ? html`<p>${I.T("Most common other answer:", "Otra respuesta más común:")} <q>${r.miss.text}</q> (${r.miss.count})</p>` : ""}`}</li>`)}</ol>
    ${asked.length ? "" : html`<p>${I.T("No questions were asked.", "No se hizo ninguna pregunta.")}</p>`}
    ${S.next.length ? html`<section><h2>${I.T("What your class can learn next", "Lo que su clase puede aprender ahora")}</h2><ul class="lv-nexts">${S.next.map((n) => html`<li><a href="${n.href}">${n.skill}</a> <span>${n.count > 1 ? I.T(`${n.count} activities`, `${n.count} actividades`) : I.T("Practice", "Práctica")}</span></li>`)}</ul></section>` : ""}</div>`;
}

const goneHTML = () =>
  html`<div class="lv-nothing"><h1 tabindex="-1">${I.T("This room is closed", "Esta sala está cerrada")}</h1><p>${I.T("A room ends when you finish it, or three hours after it opens.", "Una sala termina cuando usted la cierra o tres horas después de abrirla.")}</p><a class="lv-main" href="${BASE}/live-class">${I.T("Open a new room", "Abrir otra sala")}</a></div>`;

function boardHTML() {
  if (S.summary) return summaryHTML();
  if (S.gone) return goneHTML();
  if (!S.view || !S.setup) return html`<p class="lv-nothing" role="status">${I.T("Opening the room…", "Abriendo la sala…")}</p>`;
  return html`<div class="lv-board" role="group" aria-label="${I.S("Class board", "Pizarra de la clase")}">${S.view.phase === "lobby" ? lobbyHTML() : askHTML()}${teamsHTML()}</div><div data-panel>${panelHTML()}</div>${controlsHTML()}`;
}

// ── painting ─────────────────────────────────────────────────────────────────
function draw(before = null) {
  const box = root();
  if (!box) return;
  const hadFocus = box.contains(document.activeElement) || document.activeElement === document.body;
  box.innerHTML = toHtml(boardHTML());
  box.dataset.phase = S.summary ? "summary" : S.view?.phase || "";
  document.documentElement.classList.toggle("lv-summary-open", Boolean(S.summary));
  if (S.summary || S.gone || !S.view || !S.setup) {
    if (hadFocus) $("h1")?.focus({ preventScroll: true });
    return;
  }
  paint(null);
  const board = $(".lv-board");
  // A long question can scroll on a small screen, and the keyboard must reach it.
  if (board.scrollHeight > board.clientHeight + 1) board.tabIndex = 0;
  if (!before) return;
  if (S.view.phase === "revealed") {
    playSound("reveal");
    const q = item();
    const right = [].concat(q.answer || []).map((id) => (q.options || q.sentences || []).find((o) => o.id === id)?.text).filter(Boolean);
    announce(right.length ? I.S(`Class result. Answer: ${right.join("; ")}.`, `Resultado de la clase. Respuesta: ${right.join("; ")}.`) : I.S("The class answers are on the screen.", "Las respuestas de la clase están en la pantalla."), { toast: false });
    for (const [i, bar] of [...box.querySelectorAll("[data-fill]")].entries()) animate(bar, [{ inlineSize: "0%" }, { inlineSize: `${bar.dataset.fill}%` }], { time: "bar", delay: i * 90, fill: "backwards" });
    for (const [i, li] of [...box.querySelectorAll(".lv-cloud li, .lv-tile, .lv-heat li")].entries()) animate(li, [{ transform: "scale(.7)", opacity: 0 }, { transform: "none", opacity: 1 }], { time: "pop", ease: "spring", delay: i * 35, fill: "backwards" });
  } else if (motionOK()) animate(board, [{ transform: "translateX(40px)", opacity: 0 }, { transform: "none", opacity: 1 }], { time: "slide" });
  $("h1")?.focus({ preventScroll: true });
  box.scrollTo?.(0, 0);
}

function paint(before) {
  const v = S.view;
  const sky = $("[data-sky]");
  const here = v.people.filter((p) => p.on).length;
  const total = Math.max(v.answered, v.answered + v.waiting);
  const text = (sel, value) => {
    const el = $(sel);
    if (el && el.textContent !== String(value)) el.textContent = value;
  };
  text("[data-people]", v.phase === "lobby" ? here : total);
  text("[data-answered]", v.answered);
  const fresh = lightSky(sky, v.phase === "lobby" ? Math.min(24, here) : litStars(v.answered, total));
  if (before) for (const star of fresh) animate(star, [{ transform: "scale(.2)", opacity: 0 }, { transform: "scale(1.7)", opacity: 1, offset: 0.5 }, { transform: "none" }], { time: "burst", ease: "spring" });
  if (before && fresh.length) playSound("tile");
  sky?.classList.toggle("is-full", v.phase !== "lobby" && total > 0 && v.answered >= total);

  const names = $("[data-names]");
  if (names) {
    for (const li of [...names.children]) if (!v.people.some((p) => p.id === li.dataset.name)) li.remove();
    for (const p of v.people) {
      const li = names.querySelector(`[data-name="${p.id}"]`);
      if (li) {
        li.classList.toggle("is-off", !p.on);
        continue;
      }
      names.insertAdjacentHTML("beforeend", toHtml(nameHTML(p)));
      if (before) animate(names.lastElementChild, [{ transform: "scale(0) rotate(-8deg)" }, { transform: "scale(1.15) rotate(2deg)", offset: 0.6 }, { transform: "none" }], { time: "pop", ease: "spring" });
    }
  }
  if (before && item()?.kind === "speak" && before.clips?.length !== v.clips.length) redraw(".lv-answers", () => wallHTML(v.phase === "revealed"));
  if (before && item()?.kind === "text" && v.phase === "revealed" && (before.cloud?.length !== v.cloud.length || before.texts.length !== v.texts.length)) redraw(".lv-answers", cloudHTML);
  if (before && S.panel === "people") redraw("[data-panel]", panelHTML);
  if (!v.timer) {
    const pick = $("[data-timer-pick]");
    if (pick && document.activeElement !== pick) pick.value = "0";
  }
  paintClock();
  paintStatus();
}

/** Redraws one part and puts the focus back on the same control, or on the part's first control when it is gone. */
function redraw(sel, make) {
  const box = $(sel);
  if (!box) return;
  const active = box.contains(document.activeElement) ? document.activeElement : null;
  const at = active ? [...box.querySelectorAll("button")].indexOf(active) : -1;
  box.innerHTML = toHtml(make());
  if (at < 0) return;
  const buttons = box.querySelectorAll("button");
  (buttons[Math.min(at, buttons.length - 1)] || $("h1"))?.focus({ preventScroll: true });
}

function paintClock() {
  const left = paintTimer($("[data-sky]"), S.view?.timer, Date.now() + (S.skew || 0));
  if (S.view?.timer && !left && S.rang !== S.view.timer.endsAt) {
    S.rang = S.view.timer.endsAt;
    playSound("time");
    announce(I.S("Time is up.", "Se acabó el tiempo."), { toast: false });
  }
}

function paintStatus() {
  const el = $("[data-status]");
  const text = S?.status === "lost" ? I.S("Connection lost. Trying again…", "Se perdió la conexión. Intentando otra vez…") : "";
  if (el && el.textContent !== text) el.textContent = text;
}

function play(id) {
  const url = S.clips.get(id);
  if (!url) return S.socket.send({ t: "clip-get", id });
  S.audio?.pause();
  const tile = () => $(`[data-clip="${id}"]`);
  for (const t of root().querySelectorAll(".lv-tile.is-playing")) t.classList.remove("is-playing");
  S.audio = new Audio(url);
  S.audio.addEventListener("ended", () => tile()?.classList.remove("is-playing"));
  tile()?.classList.add("is-playing");
  S.audio.play().catch(() => {
    tile()?.classList.remove("is-playing");
    announce(I.S("This device cannot play that voice.", "Este dispositivo no puede reproducir esa voz."));
  });
}

function dropClips() {
  S.audio?.pause();
  for (const url of S.clips.values()) URL.revokeObjectURL(url);
  S.clips.clear();
}

function openPanel(name) {
  S.panel = S.panel === name ? "" : name;
  S.opener = S.panel ? name : S.opener;
  $("[data-panel]").innerHTML = toHtml(panelHTML());
  for (const b of root().querySelectorAll("[data-stage][aria-expanded]")) b.setAttribute("aria-expanded", String(b.dataset.stage === S.panel));
  if (S.panel) $("#lvPanelH").focus();
  else $(`[data-stage="${S.opener}"]`)?.focus() ?? $(".lv-main")?.focus();
}

function act(name) {
  if (!S.view && !S.summary) return;
  if (name === "start" || name === "next") {
    stopSpeech();
    dropClips();
    S.texts = false;
    S.socket.send({ t: "open", index: S.view.index + 1 });
  } else if (name === "reveal") S.socket.send({ t: "reveal" });
  else if (name === "finish") openPanel("end");
  else if (name === "end-yes") S.socket.send({ t: "end" });
  else if (name === "close") openPanel(S.panel);
  else if (name === "people" || name === "more") openPanel(name);
  else if (name === "print") window.print();
  else if (name === "say") speakDialogue(item().script.split(/(?=\b[A-Z][\w.]*(?: [A-Z][\w.]*)?: )/), { rate: 0.9 });
  else if (name === "sound") {
    setSound(!soundOn());
    redraw("[data-panel]", panelHTML);
  } else if (name === "full") {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }
}

const step = () => act({ lobby: "start", question: "reveal", revealed: last() ? "finish" : "next" }[S.view?.phase]);

// ── view contract (src/main.js) ──────────────────────────────────────────────
export async function render(ctx) {
  applyTokens();
  await Promise.all([ensureStylesheet("live-class.css"), ensureStylesheet("engage.css")]);
  I = i18nFor(ctx);
  if (!S) {
    const host = readHost();
    S = { clips: new Map(), panel: "", status: "connecting", next: [], texts: false, gone: !host, setup: null, view: null, summary: null };
    if (host) connectRoom(host);
  }
  return { title: I.S("Live class", "Clase en vivo"), chrome: "stage", html: html`<section class="lv-stage" data-live-stage aria-label="${I.S("Live class screen", "Pantalla de la clase en vivo")}"></section>` };
}

export function mount() {
  document.documentElement.classList.add("lv-on-stage");
  document.documentElement.style.setProperty("--lv-burst", TOKENS.color.gold);
  draw();
  clearInterval(tick);
  tick = setInterval(paintClock, 250);
}

export function onClick(e) {
  const t = e.target.closest("button, a, summary");
  if (!t || !root()?.contains(t)) return false;
  const d = t.dataset;
  if (d.stage) act(d.stage);
  else if (d.hideWord !== undefined) S.socket.send({ t: "hide-word", word: d.hideWord });
  else if (d.hideAnswer) S.socket.send({ t: "hide-answer", id: d.hideAnswer });
  else if (d.remove) S.socket.send({ t: "remove", id: d.remove });
  else if (d.play) play(d.play);
  else if (t.matches(".lv-texts summary")) S.texts = !t.parentElement.open;
  else return false;
  return true;
}

export function onChange(e) {
  if (e.target.matches("[data-timer-pick]")) S.socket.send({ t: "timer", seconds: Number(e.target.value) });
  if (e.target.matches("[data-teams]")) {
    S.panel = "";
    S.socket.send({ t: "teams", count: Number(e.target.value) });
    if ((Number(e.target.value) || 0) === S.view.teams.length) draw();
  }
}

export function onKey(e) {
  if (!S || S.summary || S.gone || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.key === "Escape" && S.panel) return openPanel(S.panel);
  // A focused control keeps its own keys; only the big heading, the board and the page itself take the shortcuts.
  if (e.target.closest?.("select, input, textarea, summary, a, dialog") || S.panel) return;
  const key = e.key.toLowerCase();
  if (key === "f") act("full");
  else if (key === "r" && S.view?.phase === "question") act("reveal");
  else if ((e.key === " " || e.key === "Enter") && !e.target.closest?.("button")) {
    e.preventDefault();
    step();
  }
}

export function unmount() {
  clearInterval(tick);
  stopSpeech();
  if (S) {
    dropClips();
    S.socket?.close();
  }
  S = null;
  document.documentElement.classList.remove("lv-on-stage", "lv-summary-open");
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}
