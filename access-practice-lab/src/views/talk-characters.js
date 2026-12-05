// Talk with a character (/talk-characters, /talk-characters/<scene>): short spoken-practice scenes. A friendly
// character says what a teacher wrote; the student picks a sentence frame, types, or records. No model is involved:
// the character never listens, grades or labels, and where a scene goes depends only on the authored option picked
// (or the neutral "open" node for a typed or recorded answer). Audio stays in memory on this device; nothing is
// uploaded or recognised. Read-aloud uses the browser's own speechSynthesis when it exists, and the text is always on
// screen. Scene data: src/talk/scenes.js. Walker and checks: src/talk/engine.js.
import { bandLabel, bandLabelEs } from "../bands.js";
import { crumbsHTML } from "../components.js";
import { i18nFor } from "../i18n.js";
import { canSpeak, speak, speakSpanish, stop as stopSpeech } from "../speech.js";
import { CHARACTERS, SCENES, sceneById } from "../talk/scenes.js";
import {
  PROGRESS_FIELD,
  again,
  choose,
  cleanProgress,
  closingLine,
  hint,
  reply,
  startScene,
} from "../talk/engine.js";
import { ensureSharedUi, renderLevelChipHTML, wireRecordControl } from "../ui/shared/index.js";
import { BASE, announce, ensureStylesheet, html, icon, raw, todayISO, toHtml } from "../util.js";
import { reviewMark } from "../review/mark.js";

const ui = {
  sceneId: "",
  state: null,
  shown: 0,
  closing: null,
  recorder: null,
  voiceReady: false,
  ownOpen: false,
};
const sceneIds = SCENES.map((s) => s.id);

function resetRun() {
  ui.recorder?.destroy();
  Object.assign(ui, {
    sceneId: "",
    state: null,
    shown: 0,
    closing: null,
    recorder: null,
    voiceReady: false,
    ownOpen: false,
  });
}

/** The scene's own Spanish stays a draft until a native speaker reviews it; the note shows whenever Spanish does. */
const draftNote = (I) =>
  I.mode === "en"
    ? ""
    : html`<p class="fine tc-draft">
        ${I.T("The Spanish here is a draft. A native speaker has not checked it yet.", "El español de aquí es un borrador. Todavía no lo ha revisado una persona nativa.")}
        ${reviewMark(I, "lp:talk:characters")}
      </p>`;

// ---- the two characters: original inline art, palette only (navy, teal, off-white, amber; coral for speaking) -----

const owl = `<ellipse cx="80" cy="150" rx="26" ry="5" fill="#17324D" opacity=".15"/>
  <path d="M32 92c-12 28 0 54 14 62-2-24 0-42 4-58z" fill="#1FA6A2"/><path d="M128 92c12 28 0 54-14 62 2-24 0-42-4-58z" fill="#1FA6A2"/>
  <ellipse cx="80" cy="98" rx="46" ry="50" fill="#17324D"/><path d="M44 58l10-26 18 22zM116 58l-10-26-18 22z" fill="#17324D"/>
  <ellipse cx="80" cy="112" rx="29" ry="32" fill="#F7F4EC"/><path d="M62 104q18 10 36 0M64 118q16 9 32 0" stroke="#1FA6A2" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="62" cy="74" r="17" fill="#F7F4EC"/><circle cx="98" cy="74" r="17" fill="#F7F4EC"/>
  <circle cx="62" cy="75" r="8" fill="#17324D"/><circle cx="98" cy="75" r="8" fill="#17324D"/><circle cx="65" cy="72" r="2.6" fill="#F7F4EC"/><circle cx="101" cy="72" r="2.6" fill="#F7F4EC"/>
  <path d="M72 84h16l-8 14z" fill="#F2C15B"/><path class="tc-mouth" d="M74 98q6 9 12 0z" fill="#E0674F"/>
  <rect x="62" y="148" width="12" height="6" rx="3" fill="#F2C15B"/><rect x="86" y="148" width="12" height="6" rx="3" fill="#F2C15B"/>`;

const fox = `<ellipse cx="80" cy="152" rx="30" ry="5" fill="#17324D" opacity=".15"/>
  <path d="M118 140c26-4 34-36 20-52-4 22-14 34-30 38z" fill="#F2C15B"/><path d="M138 90c-6 8-6 14-4 22 6-6 8-14 4-22z" fill="#F7F4EC"/>
  <path d="M48 150c-10-26 0-46 32-46s42 20 32 46z" fill="#F2C15B"/><path d="M62 112q18 12 36 0l-4 16q-14 8-28 0z" fill="#1FA6A2"/>
  <path d="M36 70l6-44 32 28zM124 70l-6-44-32 28z" fill="#F2C15B"/><path d="M45 56l3-18 14 12zM115 56l-3-18-14 12z" fill="#17324D"/>
  <path d="M32 78q48-52 96 0 4 32-48 44-52-12-48-44z" fill="#F2C15B"/>
  <path d="M50 96q30-16 60 0-12 26-30 26T50 96z" fill="#F7F4EC"/>
  <circle cx="62" cy="80" r="6" fill="#17324D"/><circle cx="98" cy="80" r="6" fill="#17324D"/><circle cx="64" cy="78" r="2" fill="#F7F4EC"/><circle cx="100" cy="78" r="2" fill="#F7F4EC"/>
  <ellipse cx="80" cy="97" rx="7" ry="5" fill="#17324D"/><path class="tc-mouth" d="M72 106q8 10 16 0z" fill="#E0674F"/>`;

const ART = { owl, fox };
const waves = `<g class="tc-waves" fill="none" stroke="#E0674F" stroke-width="4" stroke-linecap="round"><path d="M140 52q10 8 0 18"/><path d="M150 44q16 17 0 34"/></g>`;

/** Inline SVG for a character. Named for assistive technology; the moving parts are CSS and off under reduced motion. */
function figureHTML(I, id, size = "lg") {
  const c = CHARACTERS[id];
  const label = I.S(
    `${c.name.en}, ${c.blurb.en.replace(/^An? /, "a ").replace(/\.$/, "")}`,
    `${c.name.es}, ${c.blurb.es.replace(/^Una? /, "un ").replace(/\.$/, "")}`,
  );
  return html`<svg
    class="tc-figure tc-${size}"
    viewBox="0 0 168 160"
    role="img"
    aria-label="${label}"
    data-char="${id}"
  >
    ${raw(ART[c.kind])}${raw(waves)}
  </svg>`;
}

// ---- conversation -----------------------------------------------------------------------------------------------

function entryHTML(I, scene, e) {
  if (e.role === "character") {
    const who = CHARACTERS[scene.character].name.en;
    return html`<li class="tc-msg tc-char">
      <span class="tc-who">${who}<span class="lp-sr-only">: </span></span>
      <p class="tc-line">${I.TARGET(e.en, e.es)}</p>
    </li>`;
  }
  const body =
    e.mode === "frame"
      ? html`<p class="tc-line">${I.TARGET(e.en, e.es)}</p>`
      : e.mode === "typed"
        ? html`<p class="tc-line tc-typed">${e.text}</p>`
        : html`<p class="tc-line">
            ${icon("speaking")}
            ${I.T("You answered out loud. The recording stays on this device.", "Respondiste en voz alta. La grabación se queda en este dispositivo.")}
          </p>`;
  return html`<li class="tc-msg tc-you">
    <span class="tc-who">${I.T("You", "Tú")}<span class="lp-sr-only">: </span></span>${body}
  </li>`;
}

const logHTML = (I, scene, state) => state.log.map((e) => entryHTML(I, scene, e));

function turnHTML(I, scene, state) {
  const name = CHARACTERS[scene.character].name.en;
  const here = scene.nodes[state.node];
  if (state.ended) {
    const done = ui.closing ?? { en: "", es: "" };
    return html`<section class="tc-turn tc-end" aria-labelledby="tcTurn">
      <h2 id="tcTurn" tabindex="-1">${I.T("Scene finished", "Escena terminada")}</h2>
      <p class="tc-line">${I.TARGET(done.en, done.es)}</p>
      <p class="fine" role="status">
        ${I.T("Saved on this device: you finished this scene. Nothing else was saved.", "Guardado en este dispositivo: terminaste esta escena. No se guardó nada más.")}
      </p>
      <div class="row-actions">
        <button type="button" class="btn btn-primary" data-talk-restart>
          ${icon("replay")} ${I.T("Play this scene again", "Repetir esta escena")}
        </button>
        <a class="btn" href="${BASE}/talk-characters"
          >${icon("arrow-left")} ${I.T("Pick another scene", "Elegir otra escena")}</a
        >
      </div>
    </section>`;
  }
  return html`<section class="tc-turn" aria-labelledby="tcTurn">
    <h2 id="tcTurn" tabindex="-1">${I.T("Your turn", "Tu turno")}</h2>
    <p class="fine">
      ${I.T(`Pick a sentence. ${name} will answer.`, `Elige una oración. ${name} responderá.`)}
    </p>
    <ul class="tc-opts">
      ${here.options.map((o) => html`<li><button type="button" class="btn tc-opt" data-talk-pick="${o.id}">${I.TARGET(o.en, o.es)}</button></li>`)}
    </ul>
    <div class="row-actions tc-tools">
      ${canSpeak() ? html`<button type="button" class="btn" data-talk-hear>${icon("volume")} ${I.T(`Hear ${name}`, `Escuchar a ${name}`)}</button>` : ""}
      ${here.hint ? html`<button type="button" class="btn" data-talk-hint ${state.hinted ? "disabled" : ""}>${icon("help")} ${I.T("Hint", "Pista")}</button>` : ""}
      <button type="button" class="btn" data-talk-again>
        ${icon("retry")} ${I.T("Say it another way", "Dilo de otra manera")}
      </button>
    </div>
    ${
      here.open
        ? html`<details class="tc-own" ${ui.ownOpen ? "open" : ""}>
            <summary>
              ${I.T("Answer in your own words", "Responde con tus propias palabras")}
            </summary>
            <p class="fine">
              ${I.T(`${name} does not read, hear or grade your answer. It shows on your screen and the scene moves on.`, `${name} no lee, no escucha ni califica tu respuesta. Aparece en tu pantalla y la escena sigue.`)}
            </p>
            <div class="tc-type">
              <label for="tcType">${I.T("Type your answer", "Escribe tu respuesta")}</label>
              <input
                id="tcType"
                class="tc-input"
                type="text"
                maxlength="200"
                autocomplete="off"
                data-talk-input
              />
              <button type="button" class="btn" data-talk-send>
                ${icon("arrow-right")} ${I.T("Send", "Enviar")}
              </button>
            </div>
            <div class="tc-rec" id="tcRec"></div>
            <button
              type="button"
              class="btn btn-primary"
              data-talk-voice-go
              ${ui.voiceReady ? "" : "hidden"}
            >
              ${icon("check")} ${I.T("Use my recording and go on", "Usar mi grabación y seguir")}
            </button>
          </details>`
        : ""
    }
  </section>`;
}

// ---- pages ------------------------------------------------------------------------------------------------------

function sceneCard(I, s, done) {
  const c = CHARACTERS[s.character];
  return html`<li class="tc-card">
    ${figureHTML(I, s.character, "sm")}
    <div class="tc-card-body">
      <h3><a href="${BASE}/talk-characters/${s.id}">${I.T(s.title.en, s.title.es)}</a></h3>
      <p class="fine">
        ${I.T(`With ${c.name.en} · Grades ${s.band}`, `Con ${c.name.es} · Grados ${s.band}`)}${done ? html` · <span class="tc-done">${I.T("Finished", "Terminada")}</span>` : ""}
      </p>
      ${renderLevelChipHTMLRaw(I, s.level)}
    </div>
  </li>`;
}
const renderLevelChipHTMLRaw = (I, level) =>
  raw(renderLevelChipHTML({ I, level, kind: "speaking" }));

function notice(I) {
  return html`<p class="panel tc-notice">
    ${I.T(
      "Practice only. This is not an official WIDA test, score or placement. No computer is listening: the characters say only what a teacher wrote, and what you type or record never leaves this device.",
      "Solo práctica. No es una prueba, puntaje ni ubicación oficial de WIDA. Ninguna computadora te escucha: los personajes solo dicen lo que escribió un docente, y lo que escribes o grabas nunca sale de este dispositivo.",
    )}
  </p>`;
}

export async function render(ctx) {
  const I = i18nFor(ctx);
  await Promise.all([ensureSharedUi(), ensureStylesheet("talk-characters.css")]);
  const title = I.S("Talk with a character", "Habla con un personaje");
  const crumbs = (...more) =>
    crumbsHTML([[I.S("Lab", "Laboratorio"), `${BASE}/?grades=${ctx.band}`], ...more]);
  if (!(await flagOn())) {
    return {
      title,
      html: html`${crumbs([title, null])}
        <div class="cb tc">
          <h1 tabindex="-1">${I.T("Talk with a character", "Habla con un personaje")}</h1>
          <p class="panel">
            ${I.T("This activity is switched off right now. Everything else in the lab still works.", "Esta actividad está apagada por ahora. Todo lo demás del laboratorio sigue funcionando.")}
          </p>
        </div>`,
    };
  }
  const progress = cleanProgress(ctx.prefs?.[PROGRESS_FIELD], sceneIds);
  const scene = sceneById(ctx.route.id);
  if (!scene) {
    resetRun();
    const mine = SCENES.filter((s) => s.band === ctx.band);
    const rest = SCENES.filter((s) => s.band !== ctx.band);
    const group = (list, heading) =>
      list.length
        ? html`<section aria-label="${heading}">
            <h2>${heading}</h2>
            <ul class="tc-cards">
              ${list.map((s) => sceneCard(I, s, progress[s.id]))}
            </ul>
          </section>`
        : "";
    return {
      title,
      html: html`${crumbs([title, null])}
        <div class="cb tc">
          <header class="cb-hero">
            <p class="eyebrow">
              ${icon("speaking")} ${I.S(bandLabel(ctx.band), bandLabelEs(ctx.band))}
            </p>
            <h1 tabindex="-1">${I.T("Talk with a character", "Habla con un personaje")}</h1>
            <p class="lead">
              ${I.T("Short, friendly scenes from school. Pick what to say, type your own answer, or say it out loud.", "Escenas cortas y amables de la escuela. Elige qué decir, escribe tu propia respuesta o dilo en voz alta.")}
            </p>
          </header>
          ${notice(I)}${draftNote(I)}
          ${group(mine, I.S(`Scenes for ${bandLabel(ctx.band)}`, `Escenas para ${bandLabelEs(ctx.band)}`))}
          ${group(rest, I.S("Scenes for other grades", "Escenas para otros grados"))}
        </div>`,
    };
  }
  if (ui.sceneId !== scene.id) {
    resetRun();
    ui.sceneId = scene.id;
    ui.state = startScene(scene);
  }
  ui.shown = ui.state.log.length;
  const c = CHARACTERS[scene.character];
  return {
    title: I.S(scene.title.en, scene.title.es),
    html: html`${crumbs([title, `${BASE}/talk-characters`], [I.S(scene.title.en, scene.title.es), null])}
      <div class="cb tc" data-talk-scene="${scene.id}">
        <header class="tc-head">
          ${figureHTML(I, scene.character)}
          <div>
            <p class="eyebrow">${I.T(`With ${c.name.en}`, `Con ${c.name.es}`)}</p>
            <h1 tabindex="-1">${I.T(scene.title.en, scene.title.es)}</h1>
            <p class="lead">${I.T(scene.setting.en, scene.setting.es)}</p>
            <p>${renderLevelChipHTMLRaw(I, scene.level)}</p>
          </div>
        </header>
        ${notice(I)}${draftNote(I)}
        <div id="tcLog" role="log" aria-live="polite" aria-label="${I.S("Conversation", "Conversación")}">
          <ol class="tc-log" id="tcLogList">${logHTML(I, scene, ui.state)}</ol>
        </div>
        <div id="tcTurnHost">${turnHTML(I, scene, ui.state)}</div>
      </div>`,
  };
}

async function flagOn() {
  try {
    const { pageFlag } = await import("../../../shared/flags/page-flag.js");
    return await pageFlag("talk_characters");
  } catch {
    return true; // offline or blocked: the committed default is on
  }
}

// ---- in-place updates: the log only gains lines, so a screen reader announces just what is new ------------------

const $id = (id) => document.getElementById(id);
const here = (ctx) => sceneById(ctx.route.id);

function paintTurn(ctx, focus) {
  const I = i18nFor(ctx);
  const scene = here(ctx);
  ui.recorder?.destroy();
  ui.recorder = null;
  ui.voiceReady = false;
  $id("tcTurnHost").innerHTML = toHtml(turnHTML(I, scene, ui.state));
  wireRec(ctx, scene);
  const first = focus === "end" ? $id("tcTurn") : document.querySelector("[data-talk-pick]");
  first?.focus({ preventScroll: false });
}

function appendNew(ctx) {
  const I = i18nFor(ctx);
  const scene = here(ctx);
  const log = $id("tcLogList");
  const fresh = ui.state.log.slice(ui.shown);
  log.insertAdjacentHTML("beforeend", fresh.map((e) => toHtml(entryHTML(I, scene, e))).join(""));
  ui.shown = ui.state.log.length;
  log.lastElementChild?.scrollIntoView({
    block: "nearest",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });
}

function wireRec(ctx, scene) {
  const host = $id("tcRec");
  if (!host || !scene.nodes[ui.state.node].open) return;
  const go = () => document.querySelector("[data-talk-voice-go]");
  const ready = (on) => {
    ui.voiceReady = on;
    if (on) go()?.removeAttribute("hidden");
    else go()?.setAttribute("hidden", "");
  };
  ui.recorder = wireRecordControl(host, { I: i18nFor(ctx), onRecorded: () => ready(true), onDiscard: () => ready(false) });
}

function finishIfEnded(ctx, scene) {
  if (!ui.state.ended) return false;
  ui.closing = closingLine(scene);
  const done = cleanProgress({ ...ctx.prefs?.[PROGRESS_FIELD], [scene.id]: todayISO() }, sceneIds);
  ctx.setPrefs({ [PROGRESS_FIELD]: done });
  return true;
}

function step(ctx, next) {
  const scene = here(ctx);
  if (next.error) return false;
  ui.state = next;
  const ended = finishIfEnded(ctx, scene);
  appendNew(ctx);
  paintTurn(ctx, ended ? "end" : "pick");
  return true;
}

/** Read the newest character lines aloud with the browser's own voices. The text is already on screen. */
async function hear(ctx, lang) {
  const lines = [];
  for (const e of [...ui.state.log].reverse()) {
    if (e.role !== "character") break;
    lines.unshift(lang === "es" ? e.es : e.en);
  }
  const figure = document.querySelector(".tc-head .tc-figure");
  figure?.classList.add("is-speaking");
  try {
    if (lang === "es") {
      // speakSpanish says "no-voice" when the device has no Spanish voice; say so rather than staying silent.
      if ((await speakSpanish(lines.join(" "))) === "no-voice")
        announce(i18nFor(ctx).S("This device has no Spanish voice. Read the Spanish text on the screen.", "Este dispositivo no tiene voz en español. Lee el texto en español en la pantalla."), { tone: "warn" });
    } else await speak(lines, { lang: "en-US", persona: "guide" });
  } finally {
    figure?.classList.remove("is-speaking");
  }
}

export async function onClick(e, ctx) {
  const summary = e.target.closest?.(".tc-own > summary");
  if (summary) ui.ownOpen = !summary.parentElement.open; // the click is about to toggle it
  const t = e.target.closest?.("button");
  if (!t || !t.closest(".tc")) return false;
  const I = i18nFor(ctx);
  const scene = here(ctx);
  if (!scene || !ui.state) return false;
  if (t.matches("[data-talk-pick]"))
    return (step(ctx, choose(scene, ui.state, t.dataset.talkPick)), true);
  if (t.matches("[data-talk-again]")) {
    const next = again(scene, ui.state);
    ui.state = next;
    appendNew(ctx);
    return true;
  }
  if (t.matches("[data-talk-hint]")) {
    const next = hint(scene, ui.state);
    if (next.error) return true;
    ui.state = next;
    appendNew(ctx);
    t.disabled = true;
    document.querySelector("[data-talk-pick]")?.focus();
    return true;
  }
  if (t.matches("[data-talk-send]")) {
    const input = document.querySelector("[data-talk-input]");
    const next = reply(scene, ui.state, "typed", input?.value ?? "");
    if (next.error) {
      announce(
        I.S(
          "Type a few words first, or pick a sentence.",
          "Escribe unas palabras primero, o elige una oración.",
        ),
        "warn",
      );
      input?.focus();
      return true;
    }
    ui.ownOpen = false;
    step(ctx, next);
    return true;
  }
  if (t.matches("[data-talk-voice-go]")) {
    ui.ownOpen = false;
    step(ctx, reply(scene, ui.state, "voice"));
    return true;
  }
  if (t.matches("[data-talk-hear]")) {
    stopSpeech();
    void hear(ctx, I.mode === "es" ? "es" : "en");
    return true;
  }
  if (t.matches("[data-talk-restart]")) {
    resetRun();
    ui.sceneId = scene.id;
    ui.state = startScene(scene);
    await ctx.rerender();
    return true;
  }
  return false;
}

export function onKey(e, ctx) {
  if (e.key === "Enter" && e.target?.matches?.("[data-talk-input]")) {
    e.preventDefault();
    document.querySelector("[data-talk-send]")?.click();
  }
}

export function mount(root, ctx) {
  const scene = here(ctx);
  if (scene && ui.state) wireRec(ctx, scene);
}

export function unmount() {
  stopSpeech();
  resetRun();
}
