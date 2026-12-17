// /access-practice-lab/live-class: the teacher picks questions, chooses how names work and opens a room.
import { bandLabel, bandLabelEs } from "../bands.js";
import { loadIndex } from "../content.js";
import { applyTokens } from "../engage/tokens.js";
import { pilotCode } from "../engage/flags.js";
import { i18nFor } from "../i18n.js";
import { announce, BASE, CORE_DOMAINS, DOMAIN_META, ensureStylesheet, html, icon, raw, safeJson, storage, TIERS } from "../util.js";
import { readDraft, saveHost } from "./draft.js";
import { LIVE_GAMES, LIVE_LIMITS } from "./items.js";
import { liveStatus, openRoom } from "./net.js";
import { litStars, lightSky, skySVG } from "./parts.js";
import { itemsOfGame, itemsOfIds, itemsOfRoom } from "./sources.js";

const CLASSES_KEY = "accessPracticeLabClass:v1:teacher-classes"; // written by the Teacher Hub's class panel
const DEFAULT_PICKS = 5;
const KIND = {
  choice: ["Choose one", "Elegir una"],
  multi: ["Choose more than one", "Elegir varias"],
  evidence: ["Find the sentence", "Buscar la oración"],
  text: ["Short answer", "Respuesta corta"],
  speak: ["Say it", "Decirlo"],
};
const KIND_ICON = { choice: "check", multi: "grid", evidence: "highlighter", text: "writing", speak: "mic" };
const PROBLEM = {
  "teacher-only": ["The class code or passcode is not right. Check both and try again.", "El código de clase o la contraseña no son correctos. Revise los dos e inténtelo otra vez."],
  "too-many": ["Too many rooms opened from this network. Wait one minute and try again.", "Se abrieron demasiadas salas desde esta red. Espere un minuto e inténtelo otra vez."],
  "rate limited": ["Too many tries. Wait ten minutes and try again.", "Demasiados intentos. Espere diez minutos e inténtelo otra vez."],
  offline: ["We could not reach the room service. Check your connection and try again.", "No pudimos conectar con el servicio de salas. Revise su conexión e inténtelo otra vez."],
};

let S = null;

const savedClasses = () => {
  const list = safeJson(storage.get(CLASSES_KEY), []);
  return Array.isArray(list) ? list.filter((c) => c?.code) : [];
};

async function start(ctx) {
  const q = new URLSearchParams(location.search);
  const key = location.search;
  if (S?.key === key && S.band === ctx.band) return;
  const index = await loadIndex();
  const domains = index.bands[ctx.band]?.domains || {};
  const domain = CORE_DOMAINS.includes(q.get("domain")) && domains[q.get("domain")] ? q.get("domain") : CORE_DOMAINS.find((d) => domains[d]) || "Reading";
  const levels = Object.keys(domains[domain]?.levels || {});
  const from = q.get("ids") ? "set" : q.get("from") === "draft" && readDraft() ? "draft" : LIVE_GAMES[q.get("game")] ? `game:${q.get("game")}` : "skill";
  S = { key, band: ctx.band, levels, domain, level: levels.includes(q.get("level")) ? q.get("level") : levels[0], from, ids: (q.get("ids") || "").split(",").filter(Boolean), items: [], picked: new Set(), names: "assigned", busy: false, error: "", status: await liveStatus(pilotCode()), classCode: savedClasses()[0]?.code || "", pass: savedClasses()[0]?.passcode || "" };
  await loadItems();
}

async function loadItems() {
  if (S.from === "draft") S.items = readDraft()?.items || [];
  else if (S.from === "set") S.items = await itemsOfIds(S.ids);
  else if (S.from.startsWith("game:")) S.items = await itemsOfGame(S.from.slice(5), S.band);
  else S.items = await itemsOfRoom(S.band, S.domain, S.level);
  const all = S.from === "draft" || S.from === "set";
  S.picked = new Set(S.items.slice(0, all ? LIVE_LIMITS.items : DEFAULT_PICKS).map((i) => i.id));
}

const picks = () => S.items.filter((i) => S.picked.has(i.id)).slice(0, LIVE_LIMITS.items);

function closedHTML(I) {
  const off = S.status.reason !== "offline";
  return html`<section class="lv-closed" role="status">
    <div class="lv-closed-sky">${raw(skySVG())}</div>
    <div><h2>${off ? I.T("Live Mode is not turned on yet for this site", "El modo en vivo todavía no está activado en este sitio") : I.T("We cannot reach the room service right now", "Ahora no podemos conectar con el servicio de salas")}</h2>
    <p>${off ? I.T("In Live Mode, student nicknames and answers leave their devices for a short time. The site owner has to turn that on first. You can look at the questions below, but you cannot open a room.", "En el modo en vivo, los apodos y las respuestas salen de los dispositivos por un tiempo corto. Quien administra el sitio tiene que activarlo primero. Puede ver las preguntas, pero no abrir una sala.") : I.T("Check your connection, then reload this page.", "Revise su conexión y vuelva a cargar la página.")}</p></div>
  </section>`;
}

function sourceHTML(I) {
  const { T, S: say } = I;
  const opt = (value, label, now) => html`<option value="${value}" ${value === now ? raw("selected") : ""}>${label}</option>`;
  const own = S.from === "draft" ? [["draft", say("The set you opened", "El conjunto que abrió")]] : S.from === "set" || S.ids.length ? [["set", say("This practice set", "Este conjunto de práctica")]] : [];
  return html`<div class="lv-source">
    <label>${T("Questions from", "Preguntas de")}<select data-lv-from data-nsr-ignore>
      ${own.map(([v, l]) => opt(v, l, S.from))}${opt("skill", say("A skill", "Una destreza"), S.from)}
      ${["3-5", "6-8"].includes(S.band) ? Object.entries(LIVE_GAMES).map(([id, g]) => opt(`game:${id}`, say(...g.title), S.from)) : ""}
    </select></label>
    ${
      S.from === "skill"
        ? html`<label>${T("Skill", "Destreza")}<select data-lv-domain data-nsr-ignore>${CORE_DOMAINS.map((d) => opt(d, say(DOMAIN_META[d]?.name || d, DOMAIN_META[d]?.es || d), S.domain))}</select></label>
          <label>${T("Support", "Apoyo")}<select data-lv-level data-nsr-ignore>${S.levels.map((l) => opt(l, say(TIERS[l]?.name || l, TIERS[l]?.es || l), S.level))}</select></label>`
        : ""
    }
    <p class="lv-band">${say(bandLabel(S.band), bandLabelEs(S.band))}</p>
  </div>`;
}

function itemsHTML(I) {
  const n = picks().length;
  return html`<fieldset class="lv-items"><legend>${I.T("Pick your questions", "Elija sus preguntas")} <span data-lv-count>${n}</span></legend>
    ${S.items.length ? "" : html`<p>${I.T("Nothing here works in a live room. Pick another skill.", "Nada de esto sirve en una sala en vivo. Elija otra destreza.")}</p>`}
    <ol>${S.items.map((item) => html`<li><label class="lv-item"><input type="checkbox" data-lv-item="${item.id}" data-nsr-ignore ${S.picked.has(item.id) ? raw("checked") : ""} />
      <span class="lv-item-kind">${icon(KIND_ICON[item.kind])}<span>${I.T(...KIND[item.kind])}</span></span><span class="lv-item-text">${item.prompt}</span></label></li>`)}</ol></fieldset>`;
}

function previewHTML(I) {
  const first = picks()[0];
  return html`<div class="lv-preview" aria-hidden="true"><div class="lv-preview-sky">${raw(skySVG())}</div>
    <p class="lv-preview-code">${[..."ABC234"].map((c) => html`<b>${c}</b>`)}</p><p class="lv-preview-q" data-lv-preview>${first?.prompt || ""}</p></div>`;
}

function signInHTML(I) {
  if (S.status.teacher || !S.status.open) return "";
  const { T } = I;
  return html`<fieldset class="lv-signin"><legend>${T("Show that you are the teacher", "Confirme que es docente")}</legend>
    <p>${T("Use the class code and teacher passcode from your Teacher Hub, or", "Use el código de clase y la contraseña docente de su Centro docente, o")} <a href="/connect/classroom/">${T("sign in with Google", "inicie sesión con Google")}</a>.</p>
    <label>${T("Class code", "Código de clase")}<input data-lv-class data-nsr-ignore value="${S.classCode}" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" /></label>
    <label>${T("Teacher passcode", "Contraseña docente")}<input data-lv-pass data-nsr-ignore type="password" value="${S.pass}" maxlength="12" autocomplete="off" /></label></fieldset>`;
}

export async function render(ctx) {
  applyTokens();
  await Promise.all([ensureStylesheet("live-class.css"), start(ctx)]);
  const I = i18nFor(ctx);
  const { T } = I;
  const radio = (value, label, note) => html`<label class="lv-radio"><input type="radio" name="lvNames" value="${value}" data-lv-names data-nsr-ignore ${S.names === value ? raw("checked") : ""} /><span><b>${label}</b><small>${note}</small></span></label>`;
  return {
    title: I.S("Run live", "Hacer en vivo"),
    html: html`<div class="lv-setup">
      <header class="lv-setup-head"><h1 tabindex="-1">${T("Ask the whole class at once", "Pregunte a toda la clase a la vez")}</h1>
        <p>${T("Students join with a code and answer on their own devices. You choose when everyone sees the class result.", "Los estudiantes entran con un código y responden en su dispositivo. Usted decide cuándo se ve el resultado de la clase.")}</p></header>
      ${S.status.open ? "" : closedHTML(I)}
      <div class="lv-setup-cols"><div>${sourceHTML(I)}${itemsHTML(I)}</div>
        <div class="lv-side">${previewHTML(I)}
          <fieldset class="lv-names"><legend>${T("Names in the room", "Nombres en la sala")}</legend>
            ${radio("assigned", T("Give each student a name", "Dar un nombre a cada estudiante"), T("For example, Blue Otter 7. No real names.", "Por ejemplo, Blue Otter 7. Sin nombres reales."))}
            ${radio("choice", T("Students type a nickname", "Cada estudiante escribe un apodo"), T("Ask them not to use a full name. You can remove anyone.", "Pida que no usen su nombre completo. Usted puede sacar a cualquiera."))}</fieldset>
          ${signInHTML(I)}
          <p class="lv-error" role="alert" data-lv-error ${S.error ? "" : raw("hidden")}>${S.error ? T(...(PROBLEM[S.error] || PROBLEM.offline)) : ""}</p>
          <button type="button" class="btn btn-primary lv-open" data-lv-open ${S.status.open && picks().length && !S.busy ? "" : raw("disabled")}>${S.busy ? T("Opening…", "Abriendo…") : T("Open the room", "Abrir la sala")}</button>
          <p class="lv-privacy">${T("Names, answers and voices stay in the room while it is open. All of it is deleted when you end the session, or after three hours.", "Los nombres, las respuestas y las voces quedan en la sala mientras está abierta. Todo se borra al terminar la sesión o después de tres horas.")}</p>
        </div></div></div>`,
  };
}

export function mount(root) {
  for (const sky of root.querySelectorAll(".lv-preview-sky, .lv-closed-sky")) lightSky(sky, litStars(2, 3));
}

export async function onChange(e, ctx) {
  const t = e.target;
  if (t.matches("[data-lv-item]")) {
    S.picked[t.checked ? "add" : "delete"](t.dataset.lvItem);
    const chosen = picks();
    if (t.checked && S.picked.size > LIVE_LIMITS.items) {
      t.checked = false;
      S.picked.delete(t.dataset.lvItem);
      announce(i18nFor(ctx).S(`A room can hold ${LIVE_LIMITS.items} questions.`, `Una sala puede tener ${LIVE_LIMITS.items} preguntas.`));
      return;
    }
    document.querySelector("[data-lv-count]").textContent = chosen.length;
    document.querySelector("[data-lv-preview]").textContent = chosen[0]?.prompt || "";
    document.querySelector("[data-lv-open]").disabled = !S.status.open || !chosen.length;
    return;
  }
  if (t.matches("[data-lv-names]")) S.names = t.value;
  else if (t.matches("[data-lv-from]")) S.from = t.value;
  else if (t.matches("[data-lv-domain]")) {
    S.domain = t.value;
    S.levels = Object.keys((await loadIndex()).bands[S.band].domains[S.domain].levels);
    if (!S.levels.includes(S.level)) S.level = S.levels[0];
  } else if (t.matches("[data-lv-level]")) S.level = t.value;
  else return;
  if (t.matches("[data-lv-names]")) return;
  await loadItems();
  ctx.rerender();
}

export function onInput(e) {
  if (e.target.matches("[data-lv-class]")) S.classCode = e.target.value;
  if (e.target.matches("[data-lv-pass]")) S.pass = e.target.value;
}

export function onClick(e, ctx) {
  if (!e.target.closest("[data-lv-open]")) return false;
  void open(ctx);
  return true;
}

async function open(ctx) {
  S.busy = true;
  S.error = "";
  ctx.rerender();
  const title = S.from === "draft" ? readDraft()?.title : "";
  const room = await openRoom({ demo: pilotCode(), title, items: picks(), names: S.names, teams: 0, teacher: S.status.teacher ? null : { code: S.classCode, pass: S.pass.trim().toUpperCase() } });
  S.busy = false;
  if (room.ok) {
    saveHost({ code: room.code, token: room.hostToken });
    ctx.navigate(`${BASE}/live-class/present`);
  } else {
    S.error = room.error;
    ctx.rerender();
  }
}

export function unmount() {
  S = null;
}
