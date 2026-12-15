// WIDA Practice Tests player: one domain of one grade cluster, in the ACCESS Online screen flow.
// Shell (test bar, progress bar, Next arrow, tools) + the Listening and Reading flow; Speaking and Writing live
// in speaking.js and writing.js and share this shell. Rules from WIDA's public guides (rev. 9/2026):
//  - the Next arrow stays off until the audio has played or an answer is chosen;
//  - audio starts with Play and plays once (RA, Repeat Item Audio, allows one repeat);
//  - once Next is chosen an answer is final: there is no Back outside Writing;
//  - after every folder the routing picks the next folder (engine.js).
import { BASE, esc, html, icon, raw, toHtml } from "../util.js";
import { loadWidaForm } from "../content.js";
import { canSpeak } from "../speech.js";
import { stop as stopRecorder } from "../recorder.js";
import { playLines, stopAudio } from "./audio.js";
import { isAnswered, isCorrect, levelsFor, routeFor } from "./engine.js";
import { archiveAttempt } from "./history.js";
import {
  enhancedChoiceHTML,
  handleEnhancedChange,
  handleEnhancedClick,
  isEnhancedType,
} from "./interactions.js";
import { MODE_INFO, coachTipFor, loadMode, quickRouteFor, saveMode } from "./modes.js";
import { readLaunch } from "./launch.js";
import { loadRecord, loadSettings, saveRecord, saveSettings } from "./store.js";
import {
  applyDisplay,
  applyHighlights,
  collectHighlights,
  helpHTML,
  highlightSelection,
  mountLineGuide,
  mountNotepad,
  onSettingChange,
  onToolClick,
  optionsHTML,
  toolbarHTML,
} from "./tools.js";

export const DOMAIN_NAMES = {
  listening: ["Listening", "Comprensión auditiva"],
  reading: ["Reading", "Lectura"],
  speaking: ["Speaking", "Expresión oral"],
  writing: ["Writing", "Escritura"],
};
const TOTAL = { listening: 24, reading: 30 };
const QUICK_TOTAL = 9;
const activeRoute = (form, domain, answers) =>
  S.mode === "quick" ? quickRouteFor(form, domain, answers) : routeFor(form, domain, answers);
const totalItems = () => (S.mode === "quick" ? QUICK_TOTAL : TOTAL[S.domain]);

/** The one live session. */
export const S = { root: null, cleanups: [] };

export const domainRec = () => {
  S.rec.domains[S.domain] ||= { answers: {}, step: "directions" };
  return S.rec.domains[S.domain];
};
export const persist = () => saveRecord(S.rec);
export const T = (en, es) => S.I.T(en, es);

// ---------- media ----------
export function pictureHTML(p, cls = "") {
  if (!p) return "";
  if (p.svg)
    return html`<img
      class="wt-pic ${cls}"
      src="${BASE}/${p.svg}"
      alt="${p.alt || ""}"
      width="640"
      height="400"
      decoding="async"
    />`;
  return html`<div
    class="wt-pic wt-pic-emoji ${cls}"
    ${raw(p.alt ? `role="img" aria-label="${esc(p.alt)}"` : `aria-hidden="true"`)}
  >
    ${(p.emoji || []).map((e) => html`<span aria-hidden="true">${e}</span>`)}
  </div>`;
}

/**
 * A Play button for one audio segment. `key` names it so a replay rule can count plays. Calls onDone when the
 * audio finished (or immediately when the device cannot speak: the text is then shown instead).
 */
export function playButtonHTML(key, label = null) {
  const plays = S.plays[key] || 0;
  const limit = S.settings.repeatAudio ? 2 : 1;
  const used = plays >= limit;
  return html`<div class="wt-play" data-play-wrap="${key}">
    <button type="button" class="wt-play-btn" data-wt-play="${key}" ${raw(used ? "disabled" : "")}>
      ${icon("play")}<span>${label || T("Play", "Reproducir")}</span>
    </button>
    <span class="wt-play-meter" aria-hidden="true"><span></span></span>
    ${S.settings.repeatAudio ? html`<span class="wt-play-note">${T(`Plays left: ${limit - plays}`, `Reproducciones restantes: ${limit - plays}`)}</span>` : ""}
  </div>`;
}

export async function play(key, lines, onDone) {
  const wrap = S.root.querySelector(`[data-play-wrap="${CSS.escape(key)}"]`);
  const btn = wrap?.querySelector("button");
  S.plays[key] = (S.plays[key] || 0) + 1;
  if (btn) btn.disabled = true;
  wrap?.classList.add("is-playing");
  const bar = wrap?.querySelector(".wt-play-meter span");
  let finished = false;
  if (canSpeak()) {
    finished = await playLines(lines, {
      context: S.current?.context,
      fixed: S.current?.fixed,
      rate: S.settings.rate,
      volume: Number(S.settings.volume ?? 1),
      onLine: (i, n) => {
        if (bar) bar.style.width = `${Math.round(((i + 0.5) / n) * 100)}%`;
      },
    });
  }
  if (!S.root) return;
  wrap?.classList.remove("is-playing");
  if (S.paused && canSpeak() && !finished) {
    // Pause cut the audio off: give the play back so the student hears it whole after Resume.
    S.plays[key] = Math.max(0, S.plays[key] - 1);
    if (bar) bar.style.width = "0%";
    if (btn) btn.disabled = false;
    return;
  }
  if (bar) bar.style.width = "100%";
  if (!canSpeak() || !finished) {
    // No voice on this device (or audio was cut off): show the words so the student can go on.
    wrap?.insertAdjacentHTML(
      "afterend",
      toHtml(
        html`<div class="wt-transcript">
          <p class="wt-transcript-note">
            ${T("Audio is not available on this device. Read the words:", "El audio no está disponible en este dispositivo. Lee las palabras:")}
          </p>
          ${lines.map((l) => html`<p>${l}</p>`)}
        </div>`,
      ),
    );
  }
  const limit = S.settings.repeatAudio ? 2 : 1;
  if (btn && S.plays[key] < limit) btn.disabled = false;
  if (
    S.mode === "coach" &&
    canSpeak() &&
    finished &&
    lines.length &&
    !wrap?.parentElement?.querySelector(".wt-coach-transcript")
  ) {
    wrap?.insertAdjacentHTML(
      "afterend",
      toHtml(
        html`<details class="wt-coach-transcript">
          <summary>${T("Read transcript", "Leer transcripción")}</summary>
          ${lines.map((l) => html`<p>${l}</p>`)}
        </details>`,
      ),
    );
  }
  onDone?.();
}

// ---------- shell ----------
export function setNext(enabled, label = null) {
  const btn = S.root?.querySelector("[data-wt-next]");
  if (!btn) return;
  btn.disabled = !enabled;
  if (label) btn.querySelector(".wt-next-label").textContent = label;
}

export function setProgress(done, total) {
  const bar = S.root?.querySelector(".wt-progress");
  if (!bar) return;
  const pct = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  bar.querySelector(".wt-progress-fill").style.width = `${pct}%`;
  bar.setAttribute("aria-valuenow", String(pct));
}

/** Put a screen on the stage. `next` = { enabled, label, onNext }; `back` (Writing only) = { onBack }. */
export function showScreen(markup, { next = null, back = null, progress = null } = {}) {
  stopAudio();
  const stage = S.root.querySelector(".wt-stage");
  stage.innerHTML = toHtml(markup);
  S.onNext = next?.onNext || null;
  S.onBack = back?.onBack || null;
  const nextBtn = S.root.querySelector("[data-wt-next]");
  nextBtn.hidden = !next;
  const backBtn = S.root.querySelector("[data-wt-back]");
  backBtn.hidden = !back;
  if (next) setNext(Boolean(next.enabled), next.label || S.I.S("Next", "Siguiente"));
  if (progress) setProgress(progress[0], progress[1]);
  applyDisplay(S.root, S);
  stage.scrollTop = 0;
  const h = stage.querySelector("h2, h3, [data-focus]");
  if (h) {
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  }
}

function shellHTML() {
  const name = DOMAIN_NAMES[S.domain];
  return html`<div
    class="wt-app"
    role="application"
    aria-label="${S.I.S("Practice test", "Prueba de práctica")}"
  >
    <header class="wt-bar">
      <button type="button" class="wt-next" data-wt-next disabled>
        <span class="wt-next-label">${T("Next", "Siguiente")}</span>${icon("arrow-right")}
      </button>
      <button type="button" class="wt-back" data-wt-back hidden>
        ${icon("arrow-left")}<span>${T("Back", "Atrás")}</span>
      </button>
      <div class="wt-title">
        <h1 class="wt-title-h"><strong>${T(name[0], name[1])}</strong></h1>
        <span>${S.form.title}</span>
        ${S.mode && S.mode !== "test" ? html`<em class="wt-mode-pill">${T(...MODE_INFO[S.mode].label)}</em>` : ""}
      </div>
      ${toolbarHTML(S.I, S)}
      <a class="wt-exit" href="${BASE}/wida-tests?cluster=${S.cluster}" data-wt-exit aria-label="${S.I.S("Save and exit", "Guardar y salir")}"
        >${icon("save")}<span>${T("Save and exit", "Guardar y salir")}</span></a
      >
    </header>
    <div
      class="wt-progress"
      role="progressbar"
      aria-label="${S.I.S("Test progress", "Progreso de la prueba")}"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="0"
    >
      <span class="wt-progress-fill"></span>
    </div>
    <main class="wt-stage wt-hl-zone" id="wtStage"></main>
    <div class="wt-lineguide" hidden>
      <button
        type="button"
        class="wt-lineguide-grip"
        aria-label="${S.I.S("Move the line guide with the arrow keys", "Mueve la guía de línea con las flechas")}"
      >
        ${icon("chevron-down")}
      </button>
    </div>
    <aside class="wt-notepad" hidden aria-label="${S.I.S("Notepad", "Bloc de notas")}">
      <div class="wt-notepad-bar">
        <strong>${T("Notepad", "Bloc de notas")}</strong
        ><span>${T("Not scored", "No se califica")}</span>
        <button
          type="button"
          data-wt-tool="notepad"
          aria-label="${S.I.S("Close notepad", "Cerrar bloc de notas")}"
        >
          ${icon("close")}
        </button>
      </div>
      <textarea
        class="wt-notepad-text"
        data-wt-notes
        aria-label="${S.I.S("Notepad", "Bloc de notas")}"
      ></textarea>
    </aside>
    <div class="wt-pause" hidden>
      <div class="wt-pause-card">
        <h2>${T("Test paused", "Prueba en pausa")}</h2>
        <p>
          ${T("The audio stops while the test is paused. Your answers stay on this device.", "El audio se detiene mientras la prueba está en pausa. Tus respuestas se quedan en este dispositivo.")}
        </p>
        <button type="button" class="btn btn-primary" data-wt-resume>
          ${T("Resume", "Continuar")}
        </button>
      </div>
    </div>
    ${helpHTML(S.I)} ${optionsHTML(S.I, S)}
    <p class="visually-hidden" aria-live="polite" data-wt-live></p>
  </div>`;
}

export function say(msg) {
  const live = S.root?.querySelector("[data-wt-live]");
  if (live) live.textContent = msg;
}

// ---------- Listening and Reading ----------
const routedDone = (answers) => Object.keys(answers).length;

function choiceHTML(item, chosen, locked, crossed = []) {
  if (isEnhancedType(item.type)) return enhancedChoiceHTML(item, chosen, locked, S.I);
  const name = `q-${item.id}`;
  const picture = item.type === "picture";
  return html`<fieldset class="wt-choices ${picture ? "is-picture" : ""} n-${item.options.length}">
    <legend class="visually-hidden">${item.stem}</legend>
    ${item.options.map(
      (o, i) =>
        html`<label
          class="wt-choice ${crossed.includes(o.id) ? "is-crossed" : ""}"
          data-wt-opt="${o.id}"
        >
          <input
            type="radio"
            name="${name}"
            value="${o.id}"
            data-wt-answer="${item.id}"
            ${raw(chosen === o.id ? "checked" : "")}
            ${raw(locked ? `disabled data-locked="1"` : "")}
          />
          <span class="wt-choice-mark" aria-hidden="true">${"ABCD"[i]}</span>
          ${picture ? html`<span class="wt-choice-pic" aria-hidden="true">${o.svg ? raw(`<img src="${BASE}/${esc(o.svg)}" alt="" />`) : o.emoji}</span>` : ""}
          <span class="wt-choice-text">${o.text}</span>
        </label>`,
    )}
  </fieldset>`;
}

/** Directions screen for Listening and Reading. */
function routedDirections() {
  const listening = S.domain === "listening";
  showScreen(
    html`<section class="wt-directions">
      <h2>
        ${T(listening ? "Listening Test" : "Reading Test", listening ? "Prueba de comprensión auditiva" : "Prueba de lectura")}
      </h2>
      ${pictureHTML({ emoji: [listening ? "🎧" : "📖"], alt: "" }, "is-small")}
      <ol class="wt-steps">
        ${listening ? html`<li>${T("Put on your headphones. Press Play to hear each part. You will hear it one time.", "Ponte los audífonos. Presiona Reproducir para escuchar cada parte. La escucharás una vez.")}</li>` : html`<li>${T("Read the text. Then answer the question.", "Lee el texto. Luego responde la pregunta.")}</li>`}
        <li>${T("Choose the best answer.", "Elige la mejor respuesta.")}</li>
        <li>
          ${T("Then press the Next arrow at the top of the screen. You cannot go back to change an answer.", "Luego presiona la flecha Siguiente arriba de la pantalla. No puedes regresar a cambiar una respuesta.")}
        </li>
      </ol>
      <p class="wt-note">
        ${T("First you will try a practice question.", "Primero vas a probar una pregunta de práctica.")}
      </p>
    </section>`,
    {
      next: {
        enabled: true,
        label: S.I.S("Begin the test", "Comenzar la prueba"),
        onNext: () => go("practice-0"),
      },
    },
  );
}

/** Grades 1 and 2–3 hear the answer choices read aloud, as ACCESS Listening does. */
const READ_CHOICES = new Set(["1", "2-3"]);

/** The narrator reads the question, and in Grades 1–3 the answer choices, after the audio. */
function narrationLines(item) {
  if (!item?.stem) return [];
  const lines = [`Narrator: ${item.stem}`];
  if (READ_CHOICES.has(S.cluster) && item.type === "mc")
    item.options.forEach((o, i) => lines.push(`Narrator: ${"ABCD"[i]}. ${o.text}`));
  return lines;
}

function itemScreen(item, { folder = null, practice = false, index = 0 } = {}) {
  const d = domainRec();
  const store = practice ? (d.practice ||= {}) : d.answers;
  const chosen = store[item.id];
  const crossed = d.crossed?.[item.id] || [];
  const listening = S.domain === "listening";
  const baseAudio = practice ? item.script || [] : item.audio || [];
  const audioLines = listening ? [...baseAudio, ...narrationLines(item)] : baseAudio;
  const needsAudio = listening && audioLines.length > 0;
  const passage = !listening && folder?.passage;
  const key = `${item.id}:item`;
  const audioDone = !needsAudio || S.audioDone[key];
  const layout = passage ? "is-split" : "is-single";
  showScreen(
    html`<section class="wt-item ${layout}" data-item="${item.id}">
      ${
        passage
          ? html`<article
              class="wt-passage"
              aria-label="${S.I.S("Reading text", "Texto de lectura")}"
            >
              <h3>${passage.title}</h3>
              ${pictureHTML(folder.picture)} ${passage.paragraphs.map((p) => html`<p>${p}</p>`)}
            </article>`
          : ""
      }
      <div class="wt-question">
        ${practice ? html`<p class="wt-badge">${T("Practice question", "Pregunta de práctica")}</p>` : folder ? html`<p class="wt-folder-name">${folder.theme}</p>` : ""}
        ${listening && folder?.picture ? pictureHTML(folder.picture) : ""}
        ${needsAudio ? playButtonHTML(key) : ""}
        <h2 class="wt-stem" data-focus>${item.stem}</h2>
        ${
          S.mode === "coach" && !practice
            ? html`<details class="wt-coach-tip">
                <summary>${T("Strategy tip", "Consejo de estrategia")}</summary>
                <p>${T(...coachTipFor(item.keyUse, S.domain))}</p>
              </details>`
            : ""
        }
        ${choiceHTML(item, chosen, !audioDone, crossed)}
        ${practice && chosen ? practiceFeedback(item, chosen) : ""}
        ${S.mode === "coach" && !practice && isAnswered(item, chosen) ? coachFeedback(item, chosen) : ""}
      </div>
    </section>`,
    {
      next: {
        enabled: audioDone && isAnswered(item, chosen),
        onNext: () => {
          if (practice)
            return go(
              index + 1 < (S.form[S.domain].practice || []).length
                ? `practice-${index + 1}`
                : "begin",
            );
          advanceRouted();
        },
      },
      progress: practice ? [0, 1] : [routedDone(d.answers), totalItems()],
    },
  );
  const context = folder
    ? [...(folder.script || []), ...folder.items.flatMap((x) => x.audio || [])]
    : audioLines;
  S.current = { item, practice, key, audioLines, needsAudio, context };
  if (passage && folder)
    applyHighlights(S.root.querySelector(".wt-passage"), d.highlights?.[folder.id] || []);
}

/** Redraw the answer choices (crossed-out state survives a redraw). */
function refreshChoices() {
  const item = S.current?.item;
  const wrap = S.root?.querySelector(".wt-choices");
  if (!item || !wrap) return;
  const d = domainRec();
  const store = S.current.practice ? (d.practice ||= {}) : d.answers;
  wrap.outerHTML = toHtml(choiceHTML(item, store[item.id], false, d.crossed?.[item.id] || []));
  applyDisplay(S.root, S);
}

/** Cross Off Eliminator: mark an answer as a no, or undo it. Crossed-out answers are not scored. */
function toggleCross(optId) {
  const item = S.current?.item;
  if (!item || !optId) return;
  const d = domainRec();
  d.crossed ||= {};
  const list = new Set(d.crossed[item.id] || []);
  if (list.has(optId)) list.delete(optId);
  else list.add(optId);
  d.crossed[item.id] = [...list];
  persist();
  refreshChoices();
  say(S.I.S(`${d.crossed[item.id].length} crossed out`, `${d.crossed[item.id].length} tachadas`));
}

/** Everything behind the pause curtain is inert, so Tab cannot reach the test while it is covered. */
function setCovered(covered) {
  const curtain = S.root?.querySelector(".wt-pause");
  for (const el of curtain?.parentElement?.children || []) if (el !== curtain) el.inert = covered;
}

function pauseTest() {
  if (!S.root) return;
  // A Speaking response is timed like the real test: it cannot be paused once recording starts.
  if (S.recording)
    return say(
      S.I.S(
        "You can pause after the recording ends.",
        "Puedes pausar cuando termine la grabación.",
      ),
    );
  S.paused = true;
  stopAudio();
  S.root.querySelector(".wt-pause")?.removeAttribute("hidden");
  setCovered(true);
  applyDisplay(S.root, S);
  S.root.querySelector("[data-wt-resume]")?.focus();
  say(S.I.S("Test paused", "Prueba en pausa"));
}

function resumeTest() {
  if (!S.root) return;
  S.paused = false;
  S.root.querySelector(".wt-pause")?.setAttribute("hidden", "");
  setCovered(false);
  applyDisplay(S.root, S);
  const stage = S.root.querySelector(".wt-stage h2, .wt-stage h3, [data-focus]");
  stage?.focus({ preventScroll: true });
  say(S.I.S("Test resumed", "Prueba reanudada"));
}

function practiceFeedback(item, chosen) {
  const right = isCorrect(item, chosen);
  return html`<p class="wt-practice-fb ${right ? "is-right" : "is-wrong"}" role="status">
    ${right ? T("That's right.", "Correcto.") : T("Look again. Practice questions show you how the test works.", "Mira otra vez. Las preguntas de práctica te muestran cómo funciona la prueba.")}
  </p>`;
}

function coachFeedback(item, chosen) {
  const right = isCorrect(item, chosen);
  return html`<div
    class="wt-practice-fb wt-coach-fb ${right ? "is-right" : "is-wrong"}"
    role="status"
  >
    <strong
      >${right ? T("Correct.", "Correcto.") : T("Not quite — here is why:", "Casi — aquí tienes por qué:")}</strong
    >
    <span>${item.rationale}</span>
  </div>`;
}

function folderIntro(folder) {
  const key = `${folder.id}:script`;
  const done = Boolean(S.audioDone[key]);
  showScreen(
    html`<section class="wt-folder">
      <p class="wt-folder-name">${folder.theme}</p>
      <h2 data-focus>${folder.intro}</h2>
      ${pictureHTML(folder.picture)} ${playButtonHTML(key)}
      <p class="wt-note">
        ${T("Listen. Then press the Next arrow.", "Escucha. Luego presiona la flecha Siguiente.")}
      </p>
    </section>`,
    {
      next: { enabled: done, onNext: () => go(`item:${folder.id}:0`) },
      progress: [routedDone(domainRec().answers), totalItems()],
    },
  );
  S.current = {
    folder,
    key,
    audioLines: folder.script,
    context: [...folder.script, ...folder.items.flatMap((x) => x.audio || [])],
  };
}

/** Lock the current answer and move along the route. */
function advanceRouted() {
  const d = domainRec();
  const [, folderId, idx] = d.step.split(":");
  const route = activeRoute(S.form, S.domain, d.answers);
  const pos = route.folders.findIndex((f) => f.id === folderId);
  const folder = route.folders[pos];
  const i = Number(idx);
  if (i + 1 < folder.items.length) return go(`item:${folderId}:${i + 1}`);
  const nextFolder = route.folders[pos + 1];
  if (nextFolder)
    return go(S.domain === "listening" ? `intro:${nextFolder.id}` : `item:${nextFolder.id}:0`);
  if (route.complete) {
    d.done = true;
    d.finishedAt = new Date().toISOString();
    return go("done");
  }
}

function routedStep(step) {
  const d = domainRec();
  const practice = S.form[S.domain].practice || [];
  if (step === "directions") return routedDirections();
  if (step.startsWith("practice-")) {
    const i = Number(step.slice(9));
    if (!practice[i]) return go("begin");
    return itemScreen(practice[i], { practice: true, index: i });
  }
  if (step === "begin") {
    showScreen(
      html`<section class="wt-directions">
        <h2 data-focus>${T("Now the test begins.", "Ahora empieza la prueba.")}</h2>
        <p>
          ${T("Do your best. Some questions are easy and some are hard. That is OK.", "Haz tu mejor esfuerzo. Algunas preguntas son fáciles y otras difíciles. Está bien.")}
        </p>
      </section>`,
      {
        next: {
          enabled: true,
          onNext: () => {
            const first = activeRoute(S.form, S.domain, d.answers).folders[0];
            go(S.domain === "listening" ? `intro:${first.id}` : `item:${first.id}:0`);
          },
        },
      },
    );
    return;
  }
  const [kind, folderId, idx] = step.split(":");
  const folder = S.form[S.domain].folders.find((f) => f.id === folderId);
  if (!folder) return go("directions");
  if (kind === "intro") return folderIntro(folder);
  if (kind === "item") return itemScreen(folder.items[Number(idx)], { folder });
  if (step === "done") return doneScreen();
}

export function doneScreen() {
  const order = ["listening", "reading", "speaking", "writing"];
  const nextDomain = order[order.indexOf(S.domain) + 1];
  const name = DOMAIN_NAMES[S.domain];
  persist();
  try {
    archiveAttempt(S.cluster, S.rec, S.form);
  } catch {}
  showScreen(
    html`<section class="wt-directions wt-done">
      <h2 data-focus>
        ${T(`You finished the ${name[0]} test.`, `Terminaste la prueba de ${name[1].toLowerCase()}.`)}
      </h2>
      ${pictureHTML({ emoji: ["✅"], alt: "" }, "is-small")}
      <p>
        ${T("Your answers are saved on this device.", "Tus respuestas están guardadas en este dispositivo.")}
      </p>
      <div class="wt-done-actions">
        ${nextDomain ? html`<a class="btn btn-primary" href="${BASE}/wida-test/${S.cluster}/${nextDomain}">${T(`Go on to ${DOMAIN_NAMES[nextDomain][0]}`, `Seguir con ${DOMAIN_NAMES[nextDomain][1]}`)} ${icon("arrow-right")}</a>` : ""}
        <a class="btn" href="${BASE}/wida-test/${S.cluster}/report"
          >${T("See my practice report", "Ver mi informe de práctica")}</a
        >
        <a class="btn" href="${BASE}/wida-tests?cluster=${S.cluster}"
          >${T("Back to the test menu", "Volver al menú de pruebas")}</a
        >
      </div>
    </section>`,
    { progress: [1, 1] },
  );
}

/** Go to a step of the current domain, remembering it so a reload resumes there. */
export async function go(step) {
  const d = domainRec();
  d.step = step;
  if (!d.startedAt && step !== "directions") {
    d.startedAt = new Date().toISOString();
    // Remember the mode this domain was taken in: a Quick Check is 3 folders, not the full test route.
    d.mode = S.mode;
  }
  persist();
  if (S.domain === "speaking") return (await import("./speaking.js")).speakingStep(step);
  if (S.domain === "writing") return (await import("./writing.js")).writingStep(step);
  if (step === "done") return doneScreen();
  return routedStep(step);
}

// ---------- events ----------
function onClick(e) {
  if (e.target.closest("[data-wt-resume]")) return resumeTest();
  if (e.target.closest("[data-wt-tool='pause']")) return S.paused ? resumeTest() : pauseTest();
  if (S.paused) return;
  if (onToolClick(e, S.root, S)) return;
  const next = e.target.closest("[data-wt-next]");
  if (next && !next.disabled) return S.onNext?.();
  if (e.target.closest("[data-wt-back]")) return S.onBack?.();
  const playBtn = e.target.closest("[data-wt-play]");
  if (playBtn && !playBtn.disabled) {
    const key = playBtn.dataset.wtPlay;
    const lines = S.current?.audioLines || [];
    play(key, lines, () => {
      S.audioDone[key] = true;
      if (S.current?.key !== key) return;
      for (const input of S.root.querySelectorAll(".wt-choice input")) {
        input.dataset.locked = "";
        input.disabled = S.tool === "highlight";
      }
      const item = S.current.item;
      const chosen = item
        ? S.current.practice
          ? domainRec().practice?.[item.id]
          : domainRec().answers[item.id]
        : null;
      setNext(!item || isAnswered(item, chosen));
      S.onAudioDone?.(key);
    });
    return;
  }
  if (S.tool === "cross") {
    const opt = e.target.closest(".wt-choice[data-wt-opt]");
    if (opt && S.current?.item) {
      e.preventDefault();
      toggleCross(opt.dataset.wtOpt);
      return;
    }
  }
  if (S.current?.item && isEnhancedType(S.current.item.type)) {
    const d = domainRec();
    const store = S.current.practice ? (d.practice ||= {}) : d.answers;
    const res = handleEnhancedClick(e, S.current.item, store[S.current.item.id]);
    if (res.handled) {
      store[S.current.item.id] = res.answer;
      persist();
      const ready =
        (!S.current.needsAudio || S.audioDone[S.current.key]) &&
        isAnswered(S.current.item, res.answer);
      setNext(ready);
      const wrap = S.root.querySelector(".wt-choices");
      if (wrap) wrap.outerHTML = toHtml(choiceHTML(S.current.item, res.answer, false));
      return;
    }
  }
  S.onStageClick?.(e);
}

function onChange(e) {
  if (onSettingChange(e, S.root, S)) return;
  if (S.current?.item && isEnhancedType(S.current.item.type)) {
    const d = domainRec();
    const store = S.current.practice ? (d.practice ||= {}) : d.answers;
    const res = handleEnhancedChange(e, S.current.item, store[S.current.item.id]);
    if (res.handled) {
      store[S.current.item.id] = res.answer;
      persist();
      const ready =
        (!S.current.needsAudio || S.audioDone[S.current.key]) &&
        isAnswered(S.current.item, res.answer);
      setNext(ready);
      const wrap = S.root.querySelector(".wt-choices");
      if (wrap) wrap.outerHTML = toHtml(choiceHTML(S.current.item, res.answer, false));
      return;
    }
  }
  const input = e.target.closest("[data-wt-answer]");
  if (input && S.current?.item) {
    const d = domainRec();
    const store = S.current.practice ? (d.practice ||= {}) : d.answers;
    store[input.dataset.wtAnswer] = input.value;
    persist();
    setNext(true);
    if (S.current.practice) {
      S.root.querySelector(".wt-practice-fb")?.remove();
      S.root
        .querySelector(".wt-choices")
        .insertAdjacentHTML("afterend", toHtml(practiceFeedback(S.current.item, input.value)));
    } else if (S.mode === "coach") {
      S.root.querySelector(".wt-coach-fb")?.remove();
      S.root
        .querySelector(".wt-choices")
        .insertAdjacentHTML("afterend", toHtml(coachFeedback(S.current.item, input.value)));
    }
    return;
  }
  S.onStageChange?.(e);
}

function onInput(e) {
  if (e.target.matches("[data-wt-notes]")) {
    const d = domainRec();
    d.notes = e.target.value;
    persist();
    return;
  }
  S.onStageInput?.(e);
}

function onMouseUp() {
  if (S.tool !== "highlight") return;
  highlightSelection(S.root);
  const passage = S.root?.querySelector(".wt-passage");
  const folderId = (domainRec().step || "").split(":")[1];
  if (!passage || !folderId) return;
  const d = domainRec();
  d.highlights ||= {};
  d.highlights[folderId] = collectHighlights(passage);
  persist();
}

function onKeyDown(e) {
  if (S.paused) {
    if (e.key === "Escape") {
      e.preventDefault();
      resumeTest();
    }
    return;
  }
  if (S.tool !== "cross" || S.domain === "writing") return;
  const t = e.target;
  if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
  const idx = "ABCD".indexOf(String(e.key || "").toUpperCase());
  const option = idx >= 0 ? S.current?.item?.options?.[idx] : null;
  if (!option) return;
  e.preventDefault();
  toggleCross(option.id);
}

/** Mount the player for `cluster`/`domain` into `root`. */
export async function mountPlayer(root, ctx, I, cluster, domain) {
  // A teacher-built link (?mode=&tier=&ra=1&es=1) sets the session before the player reads the device.
  const launch = readLaunch(location.search);
  if (launch.mode) saveMode(launch.mode);
  if (launch.tier) {
    const saved = loadRecord(cluster);
    const untouched = !saved.domains?.speaking?.startedAt && !saved.domains?.writing?.startedAt;
    if (untouched && saved.tierOverride !== launch.tier) {
      saved.tierOverride = launch.tier;
      saveRecord(saved);
    }
  }
  if (launch.ra || launch.es)
    saveSettings({
      ...(launch.ra ? { repeatAudio: true } : {}),
      ...(launch.es ? { extendedSpeaking: true } : {}),
    });
  Object.assign(S, {
    root,
    ctx,
    I,
    cluster,
    domain,
    mode: loadMode(),
    tool: "pointer",
    lineGuide: false,
    notepadOpen: false,
    plays: {},
    audioDone: {},
    mask: false,
    paused: false,
    recording: false,
    current: null,
    onNext: null,
    onBack: null,
    onStageClick: null,
    onStageChange: null,
    onStageInput: null,
    onAudioDone: null,
    settings: loadSettings(),
    rec: loadRecord(cluster),
  });
  try {
    S.form = await loadWidaForm(cluster);
  } catch {
    root.innerHTML = toHtml(
      html`<p class="panel">
        ${T("This practice test could not load. Check your connection and try again.", "No se pudo cargar esta prueba. Revisa tu conexión e inténtalo de nuevo.")}
      </p>`,
    );
    return;
  }
  if (S.root !== root) return;
  root.innerHTML = toHtml(shellHTML());
  document.documentElement.classList.add("wt-open");
  const notes = root.querySelector("[data-wt-notes]");
  if (notes) notes.value = domainRec().notes || "";
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  root.addEventListener("input", onInput);
  root.addEventListener("mouseup", onMouseUp);
  document.addEventListener("keydown", onKeyDown);
  S.cleanups = [
    mountLineGuide(root),
    mountNotepad(root),
    () => {
      root.removeEventListener("click", onClick);
      root.removeEventListener("change", onChange);
      root.removeEventListener("input", onInput);
      root.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("keydown", onKeyDown);
    },
  ];
  applyDisplay(root, S);
  if (domain === "speaking" || domain === "writing") {
    const d = domainRec();
    if (!d.tier) {
      const { tierFor } = await import("./engine.js");
      d.tier = tierFor(levelsFor(S.form, S.rec), S.rec.tierOverride);
    }
  }
  const d = domainRec();
  go(d.done ? "done" : d.step || "directions");
}

export function unmountPlayer() {
  stopAudio();
  stopRecorder();
  S.onUnmount?.();
  S.onUnmount = null;
  for (const c of S.cleanups || []) c();
  S.cleanups = [];
  S.root = null;
  document.documentElement.classList.remove("wt-open");
}
